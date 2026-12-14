import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { translations } from '../translations'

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

    if (!cropsRes.error) setCrops(cropsRes.data || [])
    if (!farmsRes.error) setFarms(farmsRes.data || [])
    if (!ordersRes.error) setOrders(ordersRes.data || [])
    if (!reviewsRes.error) setReviews(reviewsRes.data || [])
    if (!logsRes.error) setQualityLogs(logsRes.data || [])
    setDataLoading(false)
  }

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
    const maxStock = Number(crop.stock_kg || 0)

    if (maxStock <= 0) {
      notify('This crop is currently out of stock.', 'error')
      return
    }

    const minQty = bulkOfferId
      ? 1
      : isBulk
      ? Math.min(maxStock, Math.max(20, Number(crop.min_order_kg || 20)))
      : Number(crop.min_order_kg || 1)

    setCart((prev) => {
      const existing = prev.find((item) => item.crop.id === crop.id)
      const startQty = Math.min(maxStock, Math.max(minQty, Number(qtyToAdd)))

      if (existing) {
        const nextQty =
          replaceQty || bulkOfferId
            ? startQty
            : Math.min(maxStock, existing.qty + Number(qtyToAdd))
        return prev.map((item) =>
          item.crop.id === crop.id
            ? { ...item, crop, qty: nextQty, isBulk, bulkOfferId }
            : item
        )
      }
      return [...prev, { crop, qty: startQty, isBulk, bulkOfferId }]
    })

    notify(
      bulkOfferId
        ? `Added negotiated bid: ${crop.crop_name} @ ₹${crop.price_per_kg}/kg`
        : isBulk
        ? `Added wholesale lot: ${crop.crop_name} @ ₹${crop.price_per_kg}/kg`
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

          const maxStock = Number(item.crop.stock_kg || 1)
          const minQty = item.isBulk
            ? Math.min(
                maxStock,
                Math.max(20, Number(item.crop.min_order_kg || 20))
              )
            : Number(item.crop.min_order_kg || 1)
          const next = item.qty + delta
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