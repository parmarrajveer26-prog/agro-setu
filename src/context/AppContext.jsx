import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { supabase } from '../supabaseClient'
import { translations } from '../translations'
import {
  getBulkMoqKg,
  getWholesalePricePerKg,
  round2,
} from '../utils/units'

const AppContext = createContext(null)

export function AppProvider({ children }) {
  const [lang, setLang] = useState(
    () => localStorage.getItem('agrosetu_lang') || 'en'
  )
  const t = translations[lang] || translations.en

  // Auth & Role Profile
  const [sessionUser, setSessionUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [showAuthModal, setShowAuthModal] = useState(false)

  // Marketplace Live Data
  const [crops, setCrops] = useState([])
  const [farms, setFarms] = useState([])
  const [orders, setOrders] = useState([])
  const [reviews, setReviews] = useState([])
  const [qualityLogs, setQualityLogs] = useState([])
  const [dataLoading, setDataLoading] = useState(true)
  const hasLoadedCropsRef = useRef(false)

  // Near-Farm User Location
  const [userLoc, setUserLoc] = useState({
    label: 'Chuda, Surendranagar',
    lat: 22.4828,
    lon: 71.6852,
  })

  // Persistent Multi-Item Cart
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('agrosetu_cart')
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })
  const [cartOpen, setCartOpen] = useState(false)

  // Global Toast
  const [toast, setToast] = useState(null)

  const notify = (message, type = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 4000)
  }

  useEffect(() => {
    localStorage.setItem('agrosetu_lang', lang)
  }, [lang])

  useEffect(() => {
    localStorage.setItem('agrosetu_cart', JSON.stringify(cart))
  }, [cart])

  const loadProfile = async (user) => {
    if (!user) {
      setProfile(null)
      return null
    }
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle()

    if (data) {
      setProfile(data)
      return data
    }

    const { data: byEmail } = await supabase
      .from('profiles')
      .select('*')
      .eq('email', user.email)
      .maybeSingle()

    if (byEmail) {
      setProfile(byEmail)
      return byEmail
    }

    const fallback = {
      id: user.id,
      email: user.email,
      full_name: user.user_metadata?.full_name || 'Agro Setu User',
      role:
        user.email?.toLowerCase() === 'parmar.rajveer26@gmail.com'
          ? 'admin'
          : user.user_metadata?.role || 'consumer',
    }
    setProfile(fallback)
    return fallback
  }

  const refreshProfile = async () => {
    if (!sessionUser) return null
    return await loadProfile(sessionUser)
  }

  const fetchAllData = async () => {
    setDataLoading(true)
    const [cropsRes, farmsRes, ordersRes, reviewsRes, logsRes] =
      await Promise.all([
        supabase
          .from('crops')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase.from('farm_directory').select('*'),
        supabase
          .from('orders')
          .select('*')
          .order('order_date', { ascending: false }),
        supabase
          .from('reviews')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('quality_logs')
          .select('*')
          .order('verified_at', { ascending: false }),
      ])

    if (!cropsRes.error) {
      hasLoadedCropsRef.current = true
      setCrops(cropsRes.data || [])
    }
    if (!farmsRes.error) setFarms(farmsRes.data || [])
    if (!ordersRes.error) setOrders(ordersRes.data || [])
    if (!reviewsRes.error) setReviews(reviewsRes.data || [])
    if (!logsRes.error) setQualityLogs(logsRes.data || [])
    setDataLoading(false)
  }

  // Live Cart Re-Sync: keeps saved basket 100% aligned with live farm prices, stock & approvals
  useEffect(() => {
    if (!hasLoadedCropsRef.current) return

    setCart((prev) => {
      if (prev.length === 0) return prev
      const cropMap = new Map(crops.map((c) => [c.id, c]))
      let changed = false

      const synced = prev
        .map((item) => {
          const live = cropMap.get(item.crop?.id)
          if (
            !live ||
            live.approval_status !== 'Approved' ||
            Number(live.stock_kg) <= 0
          ) {
            changed = true
            return null
          }

          const liveStock = round2(live.stock_kg)
          let nextQty = Math.min(liveStock, round2(item.qty))
          let nextIsBulk = Boolean(item.isBulk)
          let nextPrice = round2(live.price_per_kg)

          if (item.bulkOfferId) {
            // Keep negotiated bid price locked; drop if stock can no longer fulfill bid
            if (liveStock < round2(item.qty)) {
              changed = true
              return null
            }
            nextQty = round2(item.qty)
            nextPrice = round2(item.crop.price_per_kg)
          } else if (nextIsBulk) {
            const moq = getBulkMoqKg(liveStock, live.min_order_kg)
            if (liveStock >= 20 && nextQty >= moq) {
              nextPrice = getWholesalePricePerKg(live.price_per_kg)
            } else {
              nextIsBulk = false
              nextPrice = round2(live.price_per_kg)
            }
          } else {
            const minQty = Math.min(liveStock, Math.max(1, round2(live.min_order_kg || 1)))
            if (nextQty < minQty) nextQty = minQty
          }

          if (
            nextQty !== item.qty ||
            nextIsBulk !== Boolean(item.isBulk) ||
            nextPrice !== round2(item.crop.price_per_kg) ||
            live.stock_kg !== item.crop.stock_kg ||
            live.farmer_name !== item.crop.farmer_name
          ) {
            changed = true
            return {
              ...item,
              qty: nextQty,
              isBulk: nextIsBulk,
              crop: { ...live, price_per_kg: nextPrice },
            }
          }

          return item
        })
        .filter(Boolean)

      return changed ? synced : prev
    })
  }, [crops])

  useEffect(() => {
    document.title = 'Agro Setu | Direct Farm-to-Home & Bulk Trade Marketplace'

    supabase.auth.getSession().then(async ({ data }) => {
      const user = data?.session?.user ?? null
      setSessionUser(user)
      await loadProfile(user)
      setAuthLoading(false)
      fetchAllData()
    })

    const { data: listener } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        const user = session?.user ?? null
        setSessionUser(user)
        await loadProfile(user)
        fetchAllData()
      }
    )

    return () => listener.subscription.unsubscribe()
  }, [])

  // Cart Actions (Home Fresh, Wholesale Lots, and Negotiated Bulk Bids)
  const addToCart = (crop, qtyToAdd = 1, options = {}) => {
    const isBulk = Boolean(options.isBulk)
    const bulkOfferId = options.bulkOfferId || null
    const replaceQty = Boolean(options.replaceQty)
    const maxStock = round2(crop.stock_kg || 0)

    if (maxStock <= 0) {
      notify('This crop is currently out of stock.', 'error')
      return
    }

    const minQty = bulkOfferId
      ? 1
      : isBulk
      ? getBulkMoqKg(maxStock, crop.min_order_kg)
      : Math.min(maxStock, Math.max(1, round2(crop.min_order_kg || 1)))

    const safePrice = round2(crop.price_per_kg)
    const safeCrop = { ...crop, price_per_kg: safePrice }

    setCart((prev) => {
      const existing = prev.find((item) => item.crop.id === crop.id)
      const startQty = Math.min(maxStock, Math.max(minQty, round2(qtyToAdd)))

      if (existing) {
        const nextQty =
          replaceQty || bulkOfferId
            ? startQty
            : Math.min(maxStock, round2(existing.qty + round2(qtyToAdd)))
        return prev.map((item) =>
          item.crop.id === crop.id
            ? { ...item, crop: safeCrop, qty: nextQty, isBulk, bulkOfferId }
            : item
        )
      }
      return [...prev, { crop: safeCrop, qty: startQty, isBulk, bulkOfferId }]
    })

    notify(
      bulkOfferId
        ? `Added negotiated bid: ${crop.crop_name} @ ₹${safePrice}/kg`
        : isBulk
        ? `Added wholesale lot: ${crop.crop_name} @ ₹${safePrice}/kg`
        : `Added ${crop.crop_name} to your farm basket!`
    )
    setCartOpen(true)
  }

  const updateCartQty = (cropId, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.crop.id !== cropId) return item
          if (item.bulkOfferId) return item

          const maxStock = round2(item.crop.stock_kg || 1)
          const minQty = item.isBulk
            ? getBulkMoqKg(maxStock, item.crop.min_order_kg)
            : Math.min(maxStock, Math.max(1, round2(item.crop.min_order_kg || 1)))
          const next = round2(item.qty + delta)
          if (next < minQty) return null
          return { ...item, qty: Math.min(maxStock, next) }
        })
        .filter(Boolean)
    )
  }

  const removeFromCart = (cropId) => {
    setCart((prev) => prev.filter((item) => item.crop.id !== cropId))
  }

  const clearCart = () => setCart([])

  const role = profile?.role || (sessionUser ? 'consumer' : 'guest')
  const isAdmin = role === 'admin'
  const isFarmer = role === 'farmer' || role === 'admin'

  const logout = async () => {
    await supabase.auth.signOut()
    setProfile(null)
    notify('Logged out successfully.')
  }

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        t,
        sessionUser,
        profile,
        refreshProfile,
        role,
        isAdmin,
        isFarmer,
        authLoading,
        showAuthModal,
        setShowAuthModal,
        logout,
        crops,
        farms,
        orders,
        reviews,
        qualityLogs,
        dataLoading,
        fetchAllData,
        userLoc,
        setUserLoc,
        cart,
        cartOpen,
        setCartOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        toast,
        notify,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  return useContext(AppContext)
}