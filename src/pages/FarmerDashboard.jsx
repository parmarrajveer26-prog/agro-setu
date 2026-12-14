import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useApp } from '../context/AppContext'
import { getLocalizedCropName } from '../translations'
import { detectGpsLocation, cleanPhone, isValidPhone } from '../utils/geo'
import {
  LISTABLE_CATEGORIES,
  searchCropCatalog,
  getCatalogDisplayName,
} from '../utils/cropCatalog'
import {
  UNIT_LIST,
  getUnitShortLabel,
  toKg,
  fromKg,
  priceToPerKg,
  priceFromPerKg,
  formatNum,
  formatWeightSmart,
  getPriceTiers,
  getWholesalePricePerKg,
  round2,
} from '../utils/units'
import {
  Camera,
  Navigation,
  Plus,
  Trash2,
  Lock,
  MessageCircle,
  Loader2,
  CheckCircle,
  Package,
  Truck,
  Building2,
  Check,
  X,
  MessageSquare,
  BadgeCheck,
  Copy,
  Edit3,
  ExternalLink,
  MapPin,
  Sprout,
  ChevronDown,
  ChevronUp,
  Scale,
  Save,
  Search,
  Sparkles,
} from 'lucide-react'

const ORDER_STEPS = [
  'Order Placed',
  'Packed at Farm',
  'Out for Delivery',
  'Delivered',
]

const OFFER_BADGE = {
  Pending: 'bg-amber-100 text-amber-900',
  Accepted: 'bg-emerald-100 text-emerald-900',
  Countered: 'bg-blue-100 text-[#1E3A5F]',
  Declined: 'bg-rose-100 text-rose-800',
  Ordered: 'bg-[#EFECE6] text-[#163020]',
  Cancelled: 'bg-slate-200 text-slate-700',
}

function compressImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (event) => {
      const img = new Image()
      img.onload = () => {
        const maxWidth = 1000
        const scale = Math.min(1, maxWidth / img.width)
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob)
            else reject(new Error('Image compression failed'))
          },
          'image/jpeg',
          0.78
        )
      }
      img.onerror = () => reject(new Error('Invalid image file'))
      img.src = event.target.result
    }
    reader.onerror = () => reject(new Error('Could not read file'))
    reader.readAsDataURL(file)
  })
}

export default function FarmerDashboard() {
  const {
    isFarmer,
    isAdmin,
    sessionUser,
    profile,
    refreshProfile,
    setShowAuthModal,
    crops,
    orders,
    lang,
    t,
    fetchAllData,
    notify,
  } = useApp()

  const [upgradingRole, setUpgradingRole] = useState(false)

  // Permanent Farm Profile State
  const [editingProfile, setEditingProfile] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)
  const [detectingGps, setDetectingGps] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [farmForm, setFarmForm] = useState({
    farm_name: '',
    phone: '',
    farm_bio: '',
    farm_village: '',
    farm_taluka: '',
    farm_district: '',
    farm_state: '',
    farm_lat: '',
    farm_lon: '',
  })

  // Harvest Form State (Auto-Catalog + Independent Min Order Unit)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [cropError, setCropError] = useState('')
  const [showLocalNames, setShowLocalNames] = useState(false)
  const [catalogOpen, setCatalogOpen] = useState(false)
  const [deletingCropId, setDeletingCropId] = useState(null)
  const [updatingOrderId, setUpdatingOrderId] = useState(null)

  // Inline Stock & Price Editor State
  const [editingCropId, setEditingCropId] = useState(null)
  const [savingEdit, setSavingEdit] = useState(false)
  const [editError, setEditError] = useState('')
  const [editForm, setEditForm] = useState({
    unit: 'kg',
    price: '',
    retailPrice: '',
    stock: '',
    minOrder: '1',
    minOrderUnit: 'kg',
  })

  // Live Bulk Offers State
  const [bulkOffers, setBulkOffers] = useState([])
  const [loadingOffers, setLoadingOffers] = useState(false)
  const [counteringId, setCounteringId] = useState(null)
  const [counterUnit, setCounterUnit] = useState('kg')
  const [counterPrice, setCounterPrice] = useState('')
  const [counterNote, setCounterNote] = useState('')
  const [updatingOfferId, setUpdatingOfferId] = useState(null)

  const todayStr = new Date().toISOString().split('T')[0]

  const [form, setForm] = useState({
    crop_name: '',
    crop_name_gu: '',
    crop_name_hi: '',
    category: 'Vegetables',
    unit: 'kg',
    price_in_unit: '',
    retail_price_in_unit: '',
    stock_in_unit: '',
    min_order_in_unit: '1',
    min_order_unit: 'kg',
    quality_grade: 'Grade A - Farm Fresh',
    farming_method: 'Natural / Zero-Chemical',
    next_harvest_date: todayStr,
    image_url: '',
    description: '',
    pickup_available: true,
    delivery_available: true,
  })

  const catalogMatches = useMemo(
    () => searchCropCatalog(form.crop_name, 14),
    [form.crop_name]
  )

  const isFarmProfileReady = Boolean(
    profile?.farm_profile_completed &&
      profile?.farm_name?.trim() &&
      profile?.farm_village?.trim() &&
      profile?.farm_taluka?.trim() &&
      profile?.farm_district?.trim() &&
      isValidPhone(profile?.phone || '')
  )

  useEffect(() => {
    if (!profile) return
    setFarmForm({
      farm_name:
        profile.farm_name || profile.business_name || profile.full_name || '',
      phone: cleanPhone(profile.phone || ''),
      farm_bio: profile.farm_bio || '',
      farm_village: profile.farm_village || '',
      farm_taluka: profile.farm_taluka || '',
      farm_district: profile.farm_district || '',
      farm_state: profile.farm_state || '',
      farm_lat: profile.farm_lat ?? '',
      farm_lon: profile.farm_lon ?? '',
    })
  }, [profile])

  const fetchBulkOffers = useCallback(async () => {
    if (!sessionUser || !isFarmer) return
    setLoadingOffers(true)
    let query = supabase
      .from('bulk_offers')
      .select('*')
      .order('created_at', { ascending: false })

    if (!isAdmin) {
      query = query.eq('farmer_id', sessionUser.id)
    }

    const { data, error } = await query
    if (!error) setBulkOffers(data || [])
    setLoadingOffers(false)
  }, [sessionUser, isFarmer, isAdmin])

  useEffect(() => {
    fetchBulkOffers()
  }, [fetchBulkOffers])

  const handleUpgradeToFarmer = async () => {
    if (!sessionUser) return
    setUpgradingRole(true)
    const { error } = await supabase
      .from('profiles')
      .update({ role: 'farmer' })
      .eq('id', sessionUser.id)

    setUpgradingRole(false)
    if (error) {
      notify('Could not switch account role: ' + error.message, 'error')
      return
    }
    await refreshProfile()
    await fetchAllData()
    notify('Farmer Studio unlocked! Complete your 1-time Farm Profile below.')
  }

  if (!isFarmer) {
    return (
      <div className="bg-white rounded-3xl border border-[#E8E3DA] p-8 sm:p-10 max-w-lg mx-auto text-center space-y-4 shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-[#EFECE6] text-[#163020] flex items-center justify-center mx-auto">
          {sessionUser ? (
            <Sprout className="w-6 h-6 text-[#D96B27]" />
          ) : (
            <Lock className="w-6 h-6" />
          )}
        </div>
        <h2 className="font-editorial text-2xl font-extrabold text-[#163020]">
          {sessionUser
            ? 'Activate Your Farmer Studio'
            : 'Farmer Studio Restricted'}
        </h2>
        <p className="text-sm text-[#526056]">
          {sessionUser
            ? 'Switch your account to Farmer to receive a permanent Professional Farm ID, list fresh harvests, and receive bulk bids.'
            : 'Sign in with Google to set up your Farm Profile, list harvests, and manage direct orders.'}
        </p>
        {sessionUser ? (
          <button
            type="button"
            disabled={upgradingRole}
            onClick={handleUpgradeToFarmer}
            className="min-h-11 px-6 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white font-bold text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {upgradingRole ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Activating...
              </>
            ) : (
              'Activate Farmer Account'
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowAuthModal(true)}
            className="min-h-11 px-6 rounded-xl bg-[#163020] hover:bg-emerald-950 text-white font-bold text-sm cursor-pointer"
          >
            Sign In with Google
          </button>
        )}
      </div>
    )
  }

  // Pick a crop from the 120+ Global Catalog -> auto-fills EN, GU, HI, Category & Unit
  const handleSelectCatalogCrop = (item) => {
    const nextUnit = item.defaultUnit || 'kg'
    setForm((prev) => {
      const oldUnit = prev.unit
      const convertPrice = (val) =>
        val === '' || Number(val) <= 0
          ? val
          : formatNum(priceFromPerKg(priceToPerKg(val, oldUnit), nextUnit))
      const convertQty = (val) =>
        val === '' || Number(val) <= 0
          ? val
          : formatNum(fromKg(toKg(val, oldUnit), nextUnit))

      return {
        ...prev,
        crop_name: item.en,
        crop_name_gu: item.gu,
        crop_name_hi: item.hi,
        category: item.category,
        unit: nextUnit,
        price_in_unit: convertPrice(prev.price_in_unit),
        retail_price_in_unit: convertPrice(prev.retail_price_in_unit),
        stock_in_unit: convertQty(prev.stock_in_unit),
      }
    })
    setCatalogOpen(false)
    setCropError('')
  }

  // Auto-convert Price & Stock when switching kg <-> Man <-> Quintal (Min Order stays independent!)
  const handleFormUnitChange = (nextUnit) => {
    const oldUnit = form.unit
    if (oldUnit === nextUnit) return
    const convertPrice = (val) =>
      val === '' || Number(val) <= 0
        ? val
        : formatNum(priceFromPerKg(priceToPerKg(val, oldUnit), nextUnit))
    const convertQty = (val) =>
      val === '' || Number(val) <= 0
        ? val
        : formatNum(fromKg(toKg(val, oldUnit), nextUnit))

    setForm((prev) => ({
      ...prev,
      unit: nextUnit,
      price_in_unit: convertPrice(prev.price_in_unit),
      retail_price_in_unit: convertPrice(prev.retail_price_in_unit),
      stock_in_unit: convertQty(prev.stock_in_unit),
    }))
  }

  const handleMinOrderUnitChange = (nextMinUnit) => {
    const oldUnit = form.min_order_unit
    if (oldUnit === nextMinUnit) return
    const currentKg = toKg(form.min_order_in_unit, oldUnit)
    const converted =
      currentKg > 0 ? formatNum(fromKg(currentKg, nextMinUnit)) : '1'
    setForm((prev) => ({
      ...prev,
      min_order_unit: nextMinUnit,
      min_order_in_unit: converted,
    }))
  }

  // Live canonical preview calculations for Add Harvest form
  const previewPriceKg =
    Number(form.price_in_unit) > 0
      ? priceToPerKg(form.price_in_unit, form.unit)
      : 0
  const previewRetailKg =
    Number(form.retail_price_in_unit) > 0
      ? priceToPerKg(form.retail_price_in_unit, form.unit)
      : 0
  const previewStockKg =
    Number(form.stock_in_unit) > 0 ? toKg(form.stock_in_unit, form.unit) : 0
  const previewMinKg =
    Number(form.min_order_in_unit) > 0
      ? toKg(form.min_order_in_unit, form.min_order_unit)
      : 0
  const previewTiers = getPriceTiers(previewPriceKg)
  const previewWholesaleKg = getWholesalePricePerKg(previewPriceKg)
  const previewWholesaleTiers = getPriceTiers(previewWholesaleKg)
  const previewSavingsPct =
    previewRetailKg > previewPriceKg && previewPriceKg > 0
      ? Math.round(((previewRetailKg - previewPriceKg) / previewRetailKg) * 100)
      : 0
  const unitShort = getUnitShortLabel(form.unit)

  // Auto-GPS + Reverse Geocoding for Permanent Farm Profile
  const handleAutoDetectFarmGps = async () => {
    setProfileError('')
    setDetectingGps(true)
    try {
      const loc = await detectGpsLocation()
      setFarmForm((prev) => ({
        ...prev,
        farm_village: loc.village || prev.farm_village,
        farm_taluka: loc.taluka || prev.farm_taluka,
        farm_district: loc.district || prev.farm_district,
        farm_state: loc.state || prev.farm_state,
        farm_lat: loc.lat,
        farm_lon: loc.lon,
      }))
      if (loc.lookupFailed) {
        notify(
          'GPS coordinates captured! Please confirm village, taluka, and district.'
        )
      } else {
        notify(`Location filled: ${loc.village || loc.taluka}, ${loc.district}`)
      }
    } catch (err) {
      setProfileError(err.message)
      notify(err.message, 'error')
    } finally {
      setDetectingGps(false)
    }
  }

  const handleSaveFarmProfile = async (e) => {
    e.preventDefault()
    setProfileError('')

    const farmName = farmForm.farm_name.trim()
    const phoneDigits = cleanPhone(farmForm.phone)
    const village = farmForm.farm_village.trim()
    const taluka = farmForm.farm_taluka.trim()
    const district = farmForm.farm_district.trim()
    const state = farmForm.farm_state.trim()
    const bio = farmForm.farm_bio.trim()
    const lat = Number(farmForm.farm_lat)
    const lon = Number(farmForm.farm_lon)

    if (farmName.length < 2) {
      setProfileError('Enter your official Farm Name (at least 2 characters).')
      return
    }
    if (!isValidPhone(phoneDigits)) {
      setProfileError('Enter a valid 10-digit WhatsApp / Mobile number.')
      return
    }
    if (!village || !taluka || !district) {
      setProfileError(
        'Village/Town, Region/Taluka, and District/City cannot be empty. Tap Auto-Detect via GPS or type them in.'
      )
      return
    }
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      (lat === 0 && lon === 0)
    ) {
      setProfileError(
        'Please tap "Auto-Detect Farm Location via GPS" so nearby buyers can find your farm.'
      )
      return
    }

    setSavingProfile(true)
    const { data: updated, error } = await supabase
      .from('profiles')
      .update({
        farm_name: farmName,
        phone: phoneDigits,
        farm_bio: bio || null,
        farm_village: village,
        farm_taluka: taluka,
        farm_district: district,
        farm_state: state || null,
        farm_lat: lat,
        farm_lon: lon,
        farm_profile_completed: true,
      })
      .eq('id', sessionUser.id)
      .select()
      .single()

    if (error) {
      setSavingProfile(false)
      setProfileError(error.message)
      notify('Could not save Farm Profile: ' + error.message, 'error')
      return
    }

    await supabase
      .from('crops')
      .update({
        farm_code: updated?.farm_code || profile?.farm_code || null,
        farmer_name: farmName,
        farmer_phone: phoneDigits,
        village,
        taluka,
        district,
        latitude: lat,
        longitude: lon,
      })
      .eq('farmer_id', sessionUser.id)

    await refreshProfile()
    await fetchAllData()
    setSavingProfile(false)
    setEditingProfile(false)
    notify('Permanent Farm Profile saved! Your Farm ID is live.')
  }

  const handlePhotoSelect = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      setUploadingPhoto(true)
      const compressedBlob = await compressImage(file)
      const filePath = `${sessionUser.id}/${Date.now()}.jpg`

      const { error: uploadErr } = await supabase.storage
        .from('crop-images')
        .upload(filePath, compressedBlob, {
          contentType: 'image/jpeg',
          upsert: false,
        })

      if (uploadErr) throw uploadErr

      const { data } = supabase.storage
        .from('crop-images')
        .getPublicUrl(filePath)

      setForm((prev) => ({ ...prev, image_url: data.publicUrl }))
      notify('Crop photo compressed & uploaded!')
    } catch (err) {
      notify('Photo upload failed: ' + err.message, 'error')
    } finally {
      setUploadingPhoto(false)
    }
  }

  const handleSubmitCrop = async (e) => {
    e.preventDefault()
    setCropError('')

    if (!isFarmProfileReady) {
      setCropError(
        'Please complete and save your 1-time Farm Profile above first.'
      )
      return
    }

    const cropName = form.crop_name.trim()
    const farmPriceKg = priceToPerKg(form.price_in_unit, form.unit)
    const retailPriceKg = priceToPerKg(form.retail_price_in_unit, form.unit)
    const stockKg = toKg(form.stock_in_unit, form.unit)
    const minOrderKg = toKg(form.min_order_in_unit, form.min_order_unit)
    const desc = form.description.trim()

    if (cropName.length < 2) {
      setCropError('Select a crop from the list or type a valid Crop Name.')
      return
    }
    if (!Number.isFinite(farmPriceKg) || farmPriceKg <= 0) {
      setCropError(`Direct Farm Price per ${unitShort} must be greater than ₹0.`)
      return
    }
    if (!Number.isFinite(retailPriceKg) || retailPriceKg < farmPriceKg) {
      setCropError(
        'Market / Retail Price must be equal to or higher than your Direct Farm Price.'
      )
      return
    }
    if (!Number.isFinite(stockKg) || stockKg < 1) {
      setCropError('Available Stock must be at least 1 kg.')
      return
    }
    if (!Number.isFinite(minOrderKg) || minOrderKg < 1 || minOrderKg > stockKg) {
      setCropError(
        `Minimum Order (${formatWeightSmart(minOrderKg)}) must be at least 1 kg and cannot exceed Available Stock (${formatWeightSmart(stockKg)}).`
      )
      return
    }
    if (!form.pickup_available && !form.delivery_available) {
      setCropError(
        'Enable at least one option: Farm-Gate Pickup or Scheduled Delivery.'
      )
      return
    }

    setSubmitting(true)
    const { error } = await supabase.from('crops').insert([
      {
        farmer_id: sessionUser.id,
        farm_code: profile.farm_code || null,
        farmer_name: profile.farm_name.trim(),
        farmer_phone: cleanPhone(profile.phone),
        crop_name: cropName,
        crop_name_gu: form.crop_name_gu.trim() || cropName,
        crop_name_hi: form.crop_name_hi.trim() || cropName,
        category: form.category,
        preferred_unit: form.unit,
        price_per_kg: farmPriceKg,
        retail_price_per_kg: retailPriceKg,
        stock_kg: stockKg,
        min_order_kg: minOrderKg,
        quality_grade: form.quality_grade.trim() || 'Grade A - Farm Fresh',
        farming_method: form.farming_method,
        next_harvest_date: form.next_harvest_date || todayStr,
        district: profile.farm_district.trim(),
        taluka: profile.farm_taluka.trim(),
        village: profile.farm_village.trim(),
        latitude: Number(profile.farm_lat),
        longitude: Number(profile.farm_lon),
        image_url: form.image_url || null,
        description: desc,
        pickup_available: form.pickup_available,
        delivery_available: form.delivery_available,
        approval_status: 'Pending',
      },
    ])

    setSubmitting(false)
    if (error) {
      setCropError(error.message)
      notify('Could not submit crop: ' + error.message, 'error')
      return
    }

    notify(
      `Harvest submitted (${formatWeightSmart(stockKg)} @ ₹${formatNum(farmPriceKg)}/kg) for Admin approval!`
    )
    setForm((prev) => ({
      ...prev,
      crop_name: '',
      crop_name_gu: '',
      crop_name_hi: '',
      price_in_unit: '',
      retail_price_in_unit: '',
      stock_in_unit: '',
      min_order_in_unit: '1',
      min_order_unit: 'kg',
      image_url: '',
      description: '',
    }))
    setShowLocalNames(false)
    fetchAllData()
  }

  // Inline Edit Helpers for Listed Crops
  const startEditCrop = (crop) => {
    const unit = crop.preferred_unit || 'kg'
    setEditingCropId(crop.id)
    setEditError('')
    setEditForm({
      unit,
      price: formatNum(priceFromPerKg(crop.price_per_kg, unit)),
      retailPrice: formatNum(priceFromPerKg(crop.retail_price_per_kg, unit)),
      stock: formatNum(fromKg(crop.stock_kg, unit)),
      minOrder: formatNum(crop.min_order_kg || 1),
      minOrderUnit: 'kg',
    })
  }

  const handleEditUnitChange = (nextUnit) => {
    const oldUnit = editForm.unit
    if (oldUnit === nextUnit) return
    const convertPrice = (val) =>
      val === '' || Number(val) < 0
        ? val
        : formatNum(priceFromPerKg(priceToPerKg(val, oldUnit), nextUnit))
    const convertQty = (val) =>
      val === '' || Number(val) < 0
        ? val
        : formatNum(fromKg(toKg(val, oldUnit), nextUnit))

    setEditForm((prev) => ({
      ...prev,
      unit: nextUnit,
      price: convertPrice(prev.price),
      retailPrice: convertPrice(prev.retailPrice),
      stock: convertQty(prev.stock),
    }))
  }

  const handleEditMinUnitChange = (nextMinUnit) => {
    const oldUnit = editForm.minOrderUnit
    if (oldUnit === nextMinUnit) return
    const currentKg = toKg(editForm.minOrder, oldUnit)
    setEditForm((prev) => ({
      ...prev,
      minOrderUnit: nextMinUnit,
      minOrder: currentKg > 0 ? formatNum(fromKg(currentKg, nextMinUnit)) : '1',
    }))
  }

  const handleSaveInlineEdit = async (crop) => {
    setEditError('')
    const priceKg = priceToPerKg(editForm.price, editForm.unit)
    const retailKg = priceToPerKg(editForm.retailPrice, editForm.unit)
    const stockKg = toKg(editForm.stock, editForm.unit)
    const minKg = toKg(editForm.minOrder, editForm.minOrderUnit)

    if (!Number.isFinite(priceKg) || priceKg <= 0) {
      setEditError('Direct Farm Price must be greater than ₹0.')
      return
    }
    if (!Number.isFinite(retailKg) || retailKg < priceKg) {
      setEditError(
        'Market Price must be equal to or higher than Direct Farm Price.'
      )
      return
    }
    if (!Number.isFinite(stockKg) || stockKg < 0) {
      setEditError('Stock cannot be negative.')
      return
    }
    if (!Number.isFinite(minKg) || minKg < 1) {
      setEditError('Minimum Order must be at least 1 kg.')
      return
    }
    if (stockKg > 0 && minKg > stockKg) {
      setEditError('Minimum Order cannot be greater than available Stock.')
      return
    }

    setSavingEdit(true)
    const { error } = await supabase
      .from('crops')
      .update({
        preferred_unit: editForm.unit,
        price_per_kg: priceKg,
        retail_price_per_kg: retailKg,
        stock_kg: stockKg,
        min_order_kg: minKg,
      })
      .eq('id', crop.id)

    setSavingEdit(false)
    if (error) {
      setEditError(error.message)
      notify('Could not update listing: ' + error.message, 'error')
      return
    }

    setEditingCropId(null)
    notify(
      `Updated ${crop.crop_name}: ₹${formatNum(priceKg)}/kg • ${formatWeightSmart(stockKg)}`
    )
    fetchAllData()
  }

  const handleDeleteCrop = async (id) => {
    setDeletingCropId(id)
    const { error } = await supabase.from('crops').delete().eq('id', id)
    setDeletingCropId(null)
    if (error) {
      notify(error.message, 'error')
      return
    }
    notify('Crop listing deleted.')
    fetchAllData()
  }

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    setUpdatingOrderId(orderId)
    const { error } = await supabase
      .from('orders')
      .update({ order_status: newStatus })
      .eq('id', orderId)

    setUpdatingOrderId(null)
    if (error) {
      notify(error.message, 'error')
      return
    }
    notify(`Order updated to "${newStatus}"!`)
    fetchAllData()
  }

  const handleCounterUnitSwitch = (nextUnit) => {
    if (nextUnit === counterUnit) return
    if (counterPrice && Number(counterPrice) > 0) {
      const perKg = priceToPerKg(counterPrice, counterUnit)
      setCounterPrice(formatNum(priceFromPerKg(perKg, nextUnit)))
    }
    setCounterUnit(nextUnit)
  }

  const handleOfferDecision = async (
    offer,
    status,
    customPriceInUnit = null,
    note = ''
  ) => {
    let counterPerKg = null
    if (status === 'Countered') {
      counterPerKg = priceToPerKg(customPriceInUnit, counterUnit)
      if (!Number.isFinite(counterPerKg) || counterPerKg <= 0) {
        notify('Enter a valid counter price.', 'error')
        return
      }
    }

    setUpdatingOfferId(offer.id)
    const payload = {
      status,
      farmer_note: note.trim() || null,
      updated_at: new Date().toISOString(),
    }
    if (status === 'Countered') {
      payload.counter_price_per_kg = counterPerKg
    }

    const { error } = await supabase
      .from('bulk_offers')
      .update(payload)
      .eq('id', offer.id)

    setUpdatingOfferId(null)
    if (error) {
      notify('Could not update bulk offer: ' + error.message, 'error')
      return
    }

    notify(
      status === 'Countered'
        ? `Counter sent: ₹${formatNum(counterPerKg)}/kg (₹${formatNum(round2(counterPerKg * 20))}/Man)`
        : `Bulk offer marked as ${status}!`
    )
    setCounteringId(null)
    setCounterPrice('')
    setCounterNote('')
    fetchBulkOffers()
  }

  const copyFarmLink = () => {
    const ref =
      profile?.farm_code || encodeURIComponent(profile?.farm_name || '')
    const url = `${window.location.origin}/farm/${ref}`
    navigator.clipboard?.writeText(url)
    notify(`Copied storefront link (${profile?.farm_code || 'Farm'})!`)
  }

  const visibleCrops = isAdmin
    ? crops
    : crops.filter((c) => c.farmer_id === sessionUser?.id)

  const incomingOrders = isAdmin
    ? orders
    : orders.filter((o) => o.farmer_id === sessionUser?.id)

  const farmStorefrontRef =
    profile?.farm_code || encodeURIComponent(profile?.farm_name || '')

  const inputClass =
    'w-full min-h-11 px-3.5 bg-white border border-[#D8D2C5] rounded-xl text-sm text-[#163020] outline-none focus:border-[#163020]'

  return (
    <div className="space-y-8 pb-20 md:pb-6">
      {/* Studio Header with Professional Farm ID */}
      <section className="bg-[#163020] text-[#FAF8F5] rounded-3xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#D96B27]">
              Agro Setu Farmer Studio
            </span>
            {profile?.farm_code && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-xs font-extrabold text-[#FAF8F5]">
                <BadgeCheck className="w-3.5 h-3.5 text-[#D96B27]" />
                Farm ID: {profile.farm_code}
              </span>
            )}
          </div>
          <h1 className="font-editorial text-2xl sm:text-4xl font-extrabold">
            {profile?.farm_name || t.farmerTitle}
          </h1>
          <p className="text-[#D8E2DC] text-xs sm:text-sm">
            {isFarmProfileReady
              ? `${profile.farm_village}, ${profile.farm_taluka}, ${profile.farm_district}`
              : 'Complete your permanent 1-time Farm Profile below to start listing harvests.'}
          </p>
        </div>

        <div className="flex gap-2.5">
          <div className="px-4 py-2.5 rounded-2xl bg-white/10 border border-white/15 text-center">
            <div className="text-lg font-extrabold">{visibleCrops.length}</div>
            <div className="text-[11px] text-[#D8E2DC]">Listings</div>
          </div>
          <div className="px-4 py-2.5 rounded-2xl bg-white/10 border border-white/15 text-center">
            <div className="text-lg font-extrabold">{incomingOrders.length}</div>
            <div className="text-[11px] text-[#D8E2DC]">Orders</div>
          </div>
          <div className="px-4 py-2.5 rounded-2xl bg-[#1E3A5F] border border-white/15 text-center">
            <div className="text-lg font-extrabold">{bulkOffers.length}</div>
            <div className="text-[11px] text-blue-100">Bulk Bids</div>
          </div>
        </div>
      </section>

      {/* PERMANENT 1-TIME FARM PROFILE CARD */}
      {isFarmProfileReady && !editingProfile ? (
        <section className="bg-white rounded-3xl border border-[#E8E3DA] p-5 sm:p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-extrabold">
                <BadgeCheck className="w-3.5 h-3.5" />
                Verified Farm Profile Saved
              </span>
              {profile.farm_code && (
                <span className="px-2.5 py-1 rounded-full bg-[#EFECE6] text-[#163020] text-xs font-extrabold">
                  ID: {profile.farm_code}
                </span>
              )}
            </div>
            <div className="font-bold text-[#163020] text-base">
              {profile.farm_name} • +91 {cleanPhone(profile.phone)}
            </div>
            <div className="text-xs text-[#526056] flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#D96B27]" />
              {profile.farm_village}, {profile.farm_taluka},{' '}
              {profile.farm_district}
              {profile.farm_state ? `, ${profile.farm_state}` : ''}
            </div>
            {profile.farm_bio && (
              <p className="text-xs text-[#526056] pt-0.5 max-w-2xl">
                {profile.farm_bio}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/farm/${farmStorefrontRef}`}
              className="min-h-10 px-3.5 rounded-xl bg-[#163020] hover:bg-emerald-950 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Public Farm Page
            </Link>
            <button
              type="button"
              onClick={copyFarmLink}
              className="min-h-10 px-3.5 rounded-xl bg-[#EFECE6] hover:bg-[#E8E3DA] text-[#163020] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy ID Link
            </button>
            <button
              type="button"
              onClick={() => setEditingProfile(true)}
              className="min-h-10 px-3.5 rounded-xl bg-white border border-[#D8D2C5] hover:border-[#163020] text-[#163020] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit Farm Profile
            </button>
          </div>
        </section>
      ) : (
        <form
          onSubmit={handleSaveFarmProfile}
          className="bg-white rounded-3xl border-2 border-[#D96B27]/40 p-5 sm:p-6 shadow-xs space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8E3DA] pb-3.5">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#D96B27]">
                {isFarmProfileReady
                  ? 'Update Farm Details'
                  : 'Step 1 • Required Once'}
              </span>
              <h2 className="font-editorial text-xl font-extrabold text-[#163020]">
                Permanent Farm Profile &amp; GPS Location
              </h2>
              <p className="text-xs text-[#526056] mt-0.5">
                Fill this once. Every harvest you add will automatically use
                your verified Farm ID, contact number, and GPS location.
              </p>
            </div>

            <button
              type="button"
              disabled={detectingGps}
              onClick={handleAutoDetectFarmGps}
              className="min-h-11 px-4 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {detectingGps ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Detecting Farm Location...
                </>
              ) : (
                <>
                  <Navigation className="w-4 h-4" />
                  Auto-Detect Farm Location via GPS
                </>
              )}
            </button>
          </div>

          {profileError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800">
              {profileError}
            </div>
          )}

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-[11px] font-bold text-[#526056] mb-1">
                {t.farmerName} *
              </label>
              <input
                required
                placeholder="e.g., Parmar Natural Farm"
                value={farmForm.farm_name}
                onChange={(e) =>
                  setFarmForm({ ...farmForm, farm_name: e.target.value })
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#526056] mb-1">
                {t.farmerPhone} *
              </label>
              <input
                required
                type="tel"
                inputMode="numeric"
                maxLength={10}
                placeholder="9876543210"
                value={farmForm.phone}
                onChange={(e) =>
                  setFarmForm({ ...farmForm, phone: cleanPhone(e.target.value) })
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#526056] mb-1">
                {t.village} *
              </label>
              <input
                required
                placeholder="Auto-filled by GPS"
                value={farmForm.farm_village}
                onChange={(e) =>
                  setFarmForm({ ...farmForm, farm_village: e.target.value })
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#526056] mb-1">
                {t.taluka} *
              </label>
              <input
                required
                placeholder="Auto-filled by GPS"
                value={farmForm.farm_taluka}
                onChange={(e) =>
                  setFarmForm({ ...farmForm, farm_taluka: e.target.value })
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#526056] mb-1">
                {t.district} *
              </label>
              <input
                required
                placeholder="Auto-filled by GPS"
                value={farmForm.farm_district}
                onChange={(e) =>
                  setFarmForm({ ...farmForm, farm_district: e.target.value })
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#526056] mb-1">
                State / Province
              </label>
              <input
                placeholder="e.g., Gujarat"
                value={farmForm.farm_state}
                onChange={(e) =>
                  setFarmForm({ ...farmForm, farm_state: e.target.value })
                }
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#526056] mb-1">
              About Your Farm (Optional — shown on your Public Farm Page)
            </label>
            <textarea
              rows={2}
              placeholder="e.g., Family farm using drip irrigation and natural inputs."
              value={farmForm.farm_bio}
              onChange={(e) =>
                setFarmForm({ ...farmForm, farm_bio: e.target.value })
              }
              className="w-full px-3.5 py-2.5 bg-white border border-[#D8D2C5] rounded-xl text-sm text-[#163020] outline-none focus:border-[#163020]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="text-xs font-semibold text-[#526056]">
              {farmForm.farm_lat && farmForm.farm_lon ? (
                <span className="text-[#163020] font-bold">
                  GPS Locked: {farmForm.farm_lat}, {farmForm.farm_lon}
                </span>
              ) : (
                <span className="text-amber-800 font-bold">
                  GPS not captured yet — tap Auto-Detect Farm Location above.
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {isFarmProfileReady && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingProfile(false)
                    setProfileError('')
                  }}
                  className="min-h-11 px-4 rounded-xl bg-white border border-[#D8D2C5] text-xs font-bold text-[#526056] cursor-pointer"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={savingProfile}
                className="min-h-11 px-6 rounded-xl bg-[#163020] hover:bg-emerald-950 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {savingProfile ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving Farm Profile...
                  </>
                ) : (
                  'Save Permanent Farm Profile'
                )}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* INCOMING BULK TRADE OFFERS */}
      <section className="bg-white rounded-3xl border border-[#E8E3DA] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-editorial text-xl font-extrabold text-[#1E3A5F] flex items-center gap-2">
            <Building2 className="w-5 h-5" />
            Incoming Bulk Offers ({bulkOffers.length})
          </h2>
          {loadingOffers && (
            <Loader2 className="w-4 h-4 animate-spin text-[#526056]" />
          )}
        </div>

        {bulkOffers.length === 0 ? (
          <p className="text-sm text-[#526056]">
            No wholesale bids yet. List <strong>20+ kg (1+ Man)</strong> of
            stock below to appear automatically on the Bulk Trade Exchange.
          </p>
        ) : (
          <div className="space-y-3">
            {bulkOffers.map((offer) => {
              const isCountering = counteringId === offer.id
              const busy = updatingOfferId === offer.id
              const locked =
                offer.status === 'Ordered' || offer.status === 'Cancelled'
              const bidTiers = getPriceTiers(offer.offered_price_per_kg)
              const counterPreviewKg =
                Number(counterPrice) > 0
                  ? priceToPerKg(counterPrice, counterUnit)
                  : 0

              return (
                <div
                  key={offer.id}
                  className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA] space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[#163020]">
                          {offer.crop_name} —{' '}
                          {formatWeightSmart(offer.quantity_kg)}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                            OFFER_BADGE[offer.status] ||
                            'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {offer.status}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-[#1E3A5F]">
                        Offer Rate: ₹{bidTiers.kg}/kg • ₹{bidTiers.man}/Man • ₹
                        {bidTiers.quintal}/Quintal
                      </div>
                      <div className="text-xs text-[#526056]">
                        Buyer:{' '}
                        <strong className="text-[#163020]">
                          {offer.buyer_name}
                        </strong>
                        {offer.buyer_business ? ` (${offer.buyer_business})` : ''}
                        {offer.buyer_phone ? ` • ${offer.buyer_phone}` : ''}
                      </div>
                      <div className="text-xs font-extrabold text-[#163020]">
                        Total Bid Value: ₹
                        {Math.round(
                          Number(offer.quantity_kg) *
                            Number(offer.offered_price_per_kg)
                        )}
                        {offer.status === 'Countered' &&
                        offer.counter_price_per_kg
                          ? ` • Your Counter: ₹${formatNum(offer.counter_price_per_kg)}/kg (₹${formatNum(round2(Number(offer.counter_price_per_kg) * 20))}/Man)`
                          : ''}
                      </div>
                      {offer.buyer_note && (
                        <p className="text-xs text-[#526056] italic pt-0.5">
                          Buyer note: &quot;{offer.buyer_note}&quot;
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {offer.buyer_phone && (
                        <a
                          href={`https://wa.me/91${cleanPhone(offer.buyer_phone)}?text=${encodeURIComponent(
                            `Namaste ${offer.buyer_name}! Regarding your Agro Setu bulk offer for ${offer.crop_name} (${formatWeightSmart(offer.quantity_kg)} @ ₹${bidTiers.kg}/kg / ₹${bidTiers.man}/Man).`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="min-h-9 px-3 rounded-xl bg-[#163020] hover:bg-emerald-950 text-white text-xs font-bold flex items-center gap-1"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          WhatsApp
                        </a>
                      )}

                      {!locked && (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleOfferDecision(offer, 'Accepted')}
                            className="min-h-9 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60"
                          >
                            {busy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Check className="w-3.5 h-3.5" />
                            )}
                            Accept
                          </button>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              setCounteringId(isCountering ? null : offer.id)
                              setCounterUnit('kg')
                              setCounterPrice(
                                formatNum(offer.offered_price_per_kg)
                              )
                              setCounterNote('')
                            }}
                            className="min-h-9 px-3 rounded-xl bg-white border border-[#1E3A5F] text-[#1E3A5F] hover:bg-blue-50 text-xs font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            Counter
                          </button>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleOfferDecision(offer, 'Declined')}
                            className="min-h-9 px-3 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60"
                          >
                            <X className="w-3.5 h-3.5" />
                            Decline
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {isCountering && !locked && (
                    <div className="pt-3 border-t border-[#E8E3DA] space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={counterUnit}
                          onChange={(e) =>
                            handleCounterUnitSwitch(e.target.value)
                          }
                          className="min-h-10 px-3 rounded-xl bg-white border border-[#D8D2C5] text-xs font-bold text-[#163020]"
                        >
                          {UNIT_LIST.map((u) => (
                            <option key={u.id} value={u.id}>
                              ₹ / {u.shortLabel}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          step="any"
                          min="0.01"
                          placeholder={`Counter ₹/${getUnitShortLabel(counterUnit)}`}
                          value={counterPrice}
                          onChange={(e) => setCounterPrice(e.target.value)}
                          className="w-36 min-h-10 px-3 rounded-xl bg-white border border-[#D8D2C5] text-xs font-bold"
                        />
                        <input
                          type="text"
                          placeholder="Short note (e.g., Farm-gate pickup only)"
                          value={counterNote}
                          onChange={(e) => setCounterNote(e.target.value)}
                          className="flex-1 min-w-44 min-h-10 px-3 rounded-xl bg-white border border-[#D8D2C5] text-xs"
                        />
                        <button
                          type="button"
                          disabled={busy || !counterPrice}
                          onClick={() =>
                            handleOfferDecision(
                              offer,
                              'Countered',
                              counterPrice,
                              counterNote
                            )
                          }
                          className="min-h-10 px-4 rounded-xl bg-[#1E3A5F] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                        >
                          {busy ? 'Sending...' : 'Send Counter'}
                        </button>
                      </div>
                      {counterPreviewKg > 0 && (
                        <div className="text-[11px] font-semibold text-[#1E3A5F]">
                          Auto-Calculated: ₹{formatNum(counterPreviewKg)}/kg • ₹
                          {formatNum(round2(counterPreviewKg * 20))}/Man • ₹
                          {formatNum(round2(counterPreviewKg * 100))}/Quintal •
                          Total for {formatNum(offer.quantity_kg)} kg:{' '}
                          <strong>
                            ₹
                            {Math.round(
                              Number(offer.quantity_kg) * counterPreviewKg
                            )}
                          </strong>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* FAST AUTO-CATALOG + 3-UNIT HARVEST LISTING FORM */}
      <form
        onSubmit={handleSubmitCrop}
        className={`bg-white rounded-3xl border border-[#E8E3DA] p-5 sm:p-6 shadow-xs space-y-5 ${
          !isFarmProfileReady
            ? 'opacity-60 pointer-events-none select-none'
            : ''
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8E3DA] pb-3.5">
          <div>
            <h2 className="font-editorial text-xl font-extrabold text-[#163020] flex items-center gap-2">
              <Plus className="w-5 h-5 text-[#D96B27]" />
              {t.addNewCrop}
            </h2>
            <p className="text-xs text-[#526056] mt-0.5">
              Pick from 120+ global crops to auto-fill English, ગુજરાતી, हिन्दी
              &amp; category—or type any custom variety.
            </p>
          </div>

          {/* 3-Unit Toggle for Price & Stock */}
          <div className="flex items-center gap-1 bg-[#EFECE6] p-1 rounded-xl border border-[#E8E3DA]">
            {UNIT_LIST.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => handleFormUnitChange(u.id)}
                className={`min-h-9 px-3 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                  form.unit === u.id
                    ? 'bg-[#163020] text-white shadow-xs'
                    : 'text-[#526056] hover:text-[#163020]'
                }`}
              >
                {u.id === 'kg'
                  ? 'kg (1)'
                  : u.id === 'man'
                  ? 'Man (20 kg)'
                  : 'Quintal (100 kg)'}
              </button>
            ))}
          </div>
        </div>

        {cropError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800">
            {cropError}
          </div>
        )}

        {/* Camera / Gallery Photo Uploader */}
        <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-dashed border-[#D8D2C5] flex flex-col sm:flex-row items-center gap-4">
          <div className="w-28 h-24 rounded-2xl bg-white border border-[#E8E3DA] overflow-hidden flex items-center justify-center shrink-0">
            {form.image_url ? (
              <img
                src={form.image_url}
                alt="Crop preview"
                className="w-full h-full object-cover"
              />
            ) : (
              <Camera className="w-8 h-8 text-[#526056]" />
            )}
          </div>

          <div className="flex-1 text-center sm:text-left space-y-1.5">
            <div className="font-bold text-sm text-[#163020]">
              Upload Real Harvest Photo (Phone Camera or Gallery)
            </div>
            <p className="text-xs text-[#526056]">
              Listings with real farm photos get 3x more direct orders.
              Auto-compressed for fast mobile uploads.
            </p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
              <label className="min-h-10 px-4 rounded-xl bg-[#163020] hover:bg-emerald-950 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs">
                {uploadingPhoto ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Compressing &amp; Uploading...
                  </>
                ) : (
                  <>
                    <Camera className="w-3.5 h-3.5" />
                    Choose / Capture Photo
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoSelect}
                  disabled={uploadingPhoto}
                  className="hidden"
                />
              </label>

              {form.image_url && (
                <span className="text-xs font-bold text-[#163020] flex items-center gap-1">
                  <CheckCircle className="w-4 h-4 text-[#D96B27]" /> Photo Ready
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Core Required Harvest Inputs */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {/* Searchable 120+ Auto-Catalog Crop Picker */}
          <div className="relative">
            <label className="block text-[11px] font-bold text-[#526056] mb-1">
              Search / Select Crop (EN, ગુજરાતી, हिन्दी) *
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#526056] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                required
                autoComplete="off"
                placeholder="Type Cotton, કપાસ, Mango, Jeera..."
                value={form.crop_name}
                onFocus={() => setCatalogOpen(true)}
                onChange={(e) => {
                  setForm({ ...form, crop_name: e.target.value })
                  setCatalogOpen(true)
                }}
                className="w-full min-h-11 pl-9 pr-8 bg-white border border-[#D8D2C5] rounded-xl text-sm text-[#163020] outline-none focus:border-[#163020]"
              />
              {form.crop_name && (
                <button
                  type="button"
                  onClick={() => {
                    setForm((prev) => ({
                      ...prev,
                      crop_name: '',
                      crop_name_gu: '',
                      crop_name_hi: '',
                    }))
                    setCatalogOpen(true)
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#526056] hover:text-[#163020] cursor-pointer"
                  aria-label="Clear crop name"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {catalogOpen && (
              <div className="absolute left-0 right-0 mt-1.5 bg-white rounded-2xl shadow-xl border border-[#E8E3DA] max-h-64 overflow-y-auto z-30">
                <div className="px-3 py-2 bg-[#FAF8F5] border-b border-[#E8E3DA] flex items-center justify-between text-[11px] font-bold text-[#526056]">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-[#D96B27]" />
                    Tap to auto-fill GU / HI &amp; Category
                  </span>
                  <button
                    type="button"
                    onClick={() => setCatalogOpen(false)}
                    className="text-[#163020] underline cursor-pointer"
                  >
                    Close
                  </button>
                </div>

                {catalogMatches.map((item) => (
                  <button
                    key={`${item.category}-${item.en}`}
                    type="button"
                    onClick={() => handleSelectCatalogCrop(item)}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-[#FAF8F5] border-b border-[#E8E3DA] last:border-b-0 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#163020] truncate">
                        {getCatalogDisplayName(item, lang)}
                      </div>
                      <div className="text-[11px] text-[#526056] truncate">
                        {item.gu} • {item.hi}
                      </div>
                    </div>
                    <span className="shrink-0 px-2 py-0.5 rounded-full bg-[#EFECE6] text-[#163020] text-[10px] font-extrabold">
                      {t[item.category] || item.category}
                    </span>
                  </button>
                ))}

                {form.crop_name.trim() && (
                  <button
                    type="button"
                    onClick={() => setCatalogOpen(false)}
                    className="w-full text-left px-3.5 py-2.5 bg-[#FAF8F5] text-xs font-bold text-[#D96B27] hover:bg-[#EFECE6] cursor-pointer"
                  >
                    + Use custom variety: &quot;{form.crop_name.trim()}&quot;
                  </button>
                )}
              </div>
            )}

            {(form.crop_name_gu || form.crop_name_hi) && (
              <div className="text-[11px] font-semibold text-[#163020] mt-1 truncate">
                Auto-filled: {form.crop_name_gu || form.crop_name} •{' '}
                {form.crop_name_hi || form.crop_name}
              </div>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#526056] mb-1">
              {t.category} *
            </label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className={inputClass}
            >
              {LISTABLE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {t[cat] || cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#526056] mb-1">
              Farming Method
            </label>
            <select
              value={form.farming_method}
              onChange={(e) =>
                setForm({ ...form, farming_method: e.target.value })
              }
              className={inputClass}
            >
              <option value="Natural / Zero-Chemical">
                Natural / Zero-Chemical
              </option>
              <option value="Certified Organic">Certified Organic</option>
              <option value="Desi / Traditional">Desi / Traditional</option>
              <option value="Conventional Farm Fresh">
                Conventional Farm Fresh
              </option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#526056] mb-1">
              Your Direct Farm Price (₹ / {unitShort}) *
            </label>
            <input
              required
              type="number"
              step="any"
              min="0.01"
              placeholder={
                form.unit === 'kg'
                  ? 'e.g., 60'
                  : form.unit === 'man'
                  ? 'e.g., 1400'
                  : 'e.g., 7000'
              }
              value={form.price_in_unit}
              onChange={(e) =>
                setForm({ ...form, price_in_unit: e.target.value })
              }
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#526056] mb-1">
              Market / Retail Price (₹ / {unitShort}) *
            </label>
            <input
              required
              type="number"
              step="any"
              min="0.01"
              placeholder={
                form.unit === 'kg'
                  ? 'e.g., 85'
                  : form.unit === 'man'
                  ? 'e.g., 1700'
                  : 'e.g., 8500'
              }
              value={form.retail_price_in_unit}
              onChange={(e) =>
                setForm({ ...form, retail_price_in_unit: e.target.value })
              }
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#526056] mb-1">
              Total Harvest Stock ({unitShort}) *
            </label>
            <input
              required
              type="number"
              step="any"
              min="0.01"
              placeholder={
                form.unit === 'kg'
                  ? 'e.g., 100 (20+ Bulk)'
                  : form.unit === 'man'
                  ? 'e.g., 25 Man (= 500 kg)'
                  : 'e.g., 5 Quintal (= 500 kg)'
              }
              value={form.stock_in_unit}
              onChange={(e) =>
                setForm({ ...form, stock_in_unit: e.target.value })
              }
              className={inputClass}
            />
          </div>

          {/* Independent Minimum Order Input + Unit Selector */}
          <div>
            <label className="block text-[11px] font-bold text-[#526056] mb-1">
              Smallest Order Allowed (Min Order) *
            </label>
            <div className="flex gap-1.5">
              <input
                required
                type="number"
                step="any"
                min="0.01"
                placeholder="e.g., 1"
                value={form.min_order_in_unit}
                onChange={(e) =>
                  setForm({ ...form, min_order_in_unit: e.target.value })
                }
                className="flex-1 min-w-0 min-h-11 px-3 bg-white border border-[#D8D2C5] rounded-xl text-sm text-[#163020] outline-none focus:border-[#163020]"
              />
              <select
                value={form.min_order_unit}
                onChange={(e) => handleMinOrderUnitChange(e.target.value)}
                className="w-28 min-h-11 px-2.5 bg-[#FAF8F5] border border-[#D8D2C5] rounded-xl text-xs font-bold text-[#163020] outline-none cursor-pointer"
              >
                {UNIT_LIST.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.shortLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#526056] mb-1">
              Quality Grade
            </label>
            <input
              value={form.quality_grade}
              onChange={(e) =>
                setForm({ ...form, quality_grade: e.target.value })
              }
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#526056] mb-1">
              Next Harvest Date
            </label>
            <input
              type="date"
              value={form.next_harvest_date}
              onChange={(e) =>
                setForm({ ...form, next_harvest_date: e.target.value })
              }
              className={inputClass}
            />
          </div>
        </div>

        {/* Toggle Optional Local Name Overrides */}
        <div>
          <button
            type="button"
            onClick={() => setShowLocalNames((v) => !v)}
            className="min-h-10 px-4 rounded-xl bg-[#FAF8F5] border border-[#E8E3DA] text-xs font-bold text-[#163020] inline-flex items-center gap-2 cursor-pointer"
          >
            <span>Edit Gujarati / Hindi Translations (Auto-filled)</span>
            {showLocalNames ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          {showLocalNames && (
            <div className="grid sm:grid-cols-2 gap-3.5 p-3.5 mt-2.5 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA]">
              <input
                placeholder="Crop Name in Gujarati (ગુજરાતી)"
                value={form.crop_name_gu}
                onChange={(e) =>
                  setForm({ ...form, crop_name_gu: e.target.value })
                }
                className={inputClass}
              />
              <input
                placeholder="Crop Name in Hindi (हिन्दी)"
                value={form.crop_name_hi}
                onChange={(e) =>
                  setForm({ ...form, crop_name_hi: e.target.value })
                }
                className={inputClass}
              />
            </div>
          )}
        </div>

        {/* LIVE AUTOMATIC 3-UNIT PRICING & WEIGHT PREVIEW */}
        {(previewPriceKg > 0 || previewStockKg > 0) && (
          <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA] space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-extrabold text-[#163020] flex items-center gap-1.5">
                <Scale className="w-4 h-4 text-[#D96B27]" />
                Automatic Multi-Unit Summary
              </span>
              <div className="flex flex-wrap gap-1.5">
                {previewSavingsPct > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#D96B27]/15 text-[#D96B27] font-extrabold">
                    Buyer Saves {previewSavingsPct}%
                  </span>
                )}
                {previewStockKg >= 20 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-[#1E3A5F] font-extrabold">
                    Bulk Exchange Eligible (20+ kg)
                  </span>
                )}
              </div>
            </div>

            {previewPriceKg > 0 && (
              <div className="grid sm:grid-cols-2 gap-2 pt-1">
                <div className="p-2.5 rounded-xl bg-white border border-[#E8E3DA]">
                  <div className="text-[11px] text-[#526056] font-semibold">
                    Direct Farm Rate
                  </div>
                  <div className="font-extrabold text-[#163020] mt-0.5">
                    ₹{previewTiers.kg}/kg • ₹{previewTiers.man}/Man • ₹
                    {previewTiers.quintal}/Quintal
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-white border border-[#E8E3DA]">
                  <div className="text-[11px] text-[#526056] font-semibold">
                    Auto Wholesale Rate (-12% on 20+ kg)
                  </div>
                  <div className="font-extrabold text-[#1E3A5F] mt-0.5">
                    ₹{previewWholesaleTiers.kg}/kg • ₹
                    {previewWholesaleTiers.man}/Man • ₹
                    {previewWholesaleTiers.quintal}/Quintal
                  </div>
                </div>
              </div>
            )}

            {previewStockKg > 0 && (
              <div className="text-[#526056] font-semibold">
                Total Stock:{' '}
                <strong className="text-[#163020]">
                  {formatWeightSmart(previewStockKg)}
                </strong>
                {previewMinKg > 0 && (
                  <>
                    {' '}
                    • Min Buyer Order:{' '}
                    <strong className="text-[#163020]">
                      {formatWeightSmart(previewMinKg)}
                    </strong>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        <textarea
          rows={2}
          placeholder="Short harvest note (taste, variety, freshly plucked timing)..."
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="w-full px-3.5 py-2.5 bg-white border border-[#D8D2C5] rounded-xl text-sm text-[#163020] outline-none focus:border-[#163020]"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-[#163020]">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={form.pickup_available}
                onChange={(e) =>
                  setForm({ ...form, pickup_available: e.target.checked })
                }
              />
              Allow Farm-Gate Pickup (₹0)
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={form.delivery_available}
                onChange={(e) =>
                  setForm({ ...form, delivery_available: e.target.checked })
                }
              />
              Allow Scheduled Delivery
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting || uploadingPhoto || !isFarmProfileReady}
            className="min-h-12 px-7 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white font-bold text-sm shadow-xs inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Publishing Harvest...
              </>
            ) : (
              t.submitCrop
            )}
          </button>
        </div>
      </form>

      {/* INCOMING ORDERS DISPATCH PANEL */}
      <section className="bg-white rounded-3xl border border-[#E8E3DA] p-5 sm:p-6 shadow-xs space-y-4">
        <h2 className="font-editorial text-xl font-extrabold text-[#163020] flex items-center gap-2">
          <Truck className="w-5 h-5 text-[#D96B27]" />
          {t.incomingOrders} ({incomingOrders.length})
        </h2>

        {incomingOrders.length === 0 ? (
          <p className="text-sm text-[#526056]">
            No incoming farm orders yet. Once a customer places an order, you
            can update packing &amp; delivery status right here.
          </p>
        ) : (
          <div className="space-y-3">
            {incomingOrders.map((o) => {
              const isCancelled = o.order_status === 'Cancelled'
              return (
                <div
                  key={o.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA]"
                >
                  <div className="space-y-0.5">
                    <div className="font-bold text-[#163020] text-sm flex flex-wrap items-center gap-2">
                      <span>
                        {o.crop_name} — {formatWeightSmart(o.quantity_kg)}{' '}
                        <span className="text-[#D96B27]">
                          (₹{o.total_price})
                        </span>
                      </span>
                      {isCancelled && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[11px] font-extrabold">
                          Cancelled by Buyer
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#526056]">
                      Buyer:{' '}
                      <strong className="text-[#163020]">
                        {o.consumer_name}
                      </strong>{' '}
                      ({o.consumer_phone}) •{' '}
                      <strong>
                        {o.fulfillment_type || 'Scheduled Delivery'}
                      </strong>
                    </div>
                    <div className="text-xs text-[#526056]">
                      Address: {o.delivery_address} • Payment: {o.payment_mode}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {o.consumer_phone && (
                      <a
                        href={`https://wa.me/91${cleanPhone(o.consumer_phone)}?text=${encodeURIComponent(
                          `Hello ${o.consumer_name}! Update from Agro Setu: Your order for ${o.crop_name} (${formatWeightSmart(o.quantity_kg)}) is currently "${o.order_status}".`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="min-h-10 px-3.5 rounded-xl bg-[#163020] hover:bg-emerald-950 text-white text-xs font-bold flex items-center gap-1.5"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Buyer
                      </a>
                    )}

                    {!isCancelled && (
                      <select
                        disabled={updatingOrderId === o.id}
                        value={o.order_status}
                        onChange={(e) =>
                          handleUpdateOrderStatus(o.id, e.target.value)
                        }
                        className="min-h-10 px-3 rounded-xl border border-[#D8D2C5] bg-white text-xs font-bold text-[#163020] disabled:opacity-60"
                      >
                        {ORDER_STEPS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* MY LISTED CROPS WITH INLINE STOCK & PRICE EDITOR */}
      <section className="bg-white rounded-3xl border border-[#E8E3DA] p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h2 className="font-editorial text-xl font-extrabold text-[#163020] flex items-center gap-2">
            <Package className="w-5 h-5 text-[#D96B27]" />
            {t.myListedCrops} ({visibleCrops.length})
          </h2>
          <p className="text-xs text-[#526056] mt-0.5">
            Update today&apos;s rate or restock directly in kg, Man, or Quintal
            without deleting your listing or losing reviews.
          </p>
        </div>

        {visibleCrops.length === 0 ? (
          <p className="text-sm text-[#526056]">
            You haven&apos;t listed any crops yet. Add your first harvest above!
          </p>
        ) : (
          <div className="space-y-3">
            {visibleCrops.map((c) => {
              const isEditing = editingCropId === c.id
              const tiers = getPriceTiers(c.price_per_kg)
              const editShort = getUnitShortLabel(editForm.unit)
              const editPreviewKg =
                Number(editForm.price) > 0
                  ? priceToPerKg(editForm.price, editForm.unit)
                  : 0
              const editPreviewStockKg =
                Number(editForm.stock) >= 0
                  ? toKg(editForm.stock, editForm.unit)
                  : 0
              const editPreviewMinKg =
                Number(editForm.minOrder) > 0
                  ? toKg(editForm.minOrder, editForm.minOrderUnit)
                  : 0

              return (
                <div
                  key={c.id}
                  className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA] space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {c.image_url ? (
                        <img
                          src={c.image_url}
                          alt={c.crop_name}
                          className="w-12 h-12 rounded-xl object-cover border border-[#E8E3DA] shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-[#EFECE6] flex items-center justify-center text-xl shrink-0">
                          🌱
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="font-bold text-[#163020] text-sm flex flex-wrap items-center gap-1.5">
                          <span>{getLocalizedCropName(c, lang)}</span>
                          <span className="px-2 py-0.5 rounded-full bg-[#EFECE6] text-[#163020] text-[10px] font-extrabold">
                            {t[c.category] || c.category}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                              c.approval_status === 'Approved'
                                ? 'bg-emerald-100 text-emerald-900'
                                : c.approval_status === 'Pending'
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {c.approval_status}
                          </span>
                          {Number(c.stock_kg) >= 20 && (
                            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#1E3A5F] text-[10px] font-extrabold">
                              Bulk Eligible
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-bold text-[#163020] mt-0.5">
                          ₹{tiers.kg}/kg • ₹{tiers.man}/Man • ₹{tiers.quintal}
                          /Qtl
                        </div>
                        <div className="text-xs text-[#526056]">
                          Stock:{' '}
                          <strong className="text-[#163020]">
                            {formatWeightSmart(c.stock_kg)}
                          </strong>{' '}
                          • Min: {formatWeightSmart(c.min_order_kg || 1)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          isEditing ? setEditingCropId(null) : startEditCrop(c)
                        }
                        className="min-h-9 px-3 rounded-xl bg-white border border-[#D8D2C5] hover:border-[#163020] text-[#163020] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-[#D96B27]" />
                        {isEditing ? 'Close' : 'Edit Stock / Price'}
                      </button>

                      <button
                        type="button"
                        disabled={deletingCropId === c.id}
                        onClick={() => handleDeleteCrop(c.id)}
                        className="text-rose-600 hover:bg-rose-50 p-2 rounded-xl cursor-pointer disabled:opacity-50"
                        title={t.delete}
                      >
                        {deletingCropId === c.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Inline 3-Unit Stock & Price Editor */}
                  {isEditing && (
                    <div className="pt-3 border-t border-[#E8E3DA] space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[#163020]">
                          Quick Update Rate &amp; Stock
                        </span>
                        <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-[#E8E3DA]">
                          {UNIT_LIST.map((u) => (
                            <button
                              key={u.id}
                              type="button"
                              onClick={() => handleEditUnitChange(u.id)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                                editForm.unit === u.id
                                  ? 'bg-[#163020] text-white'
                                  : 'text-[#526056]'
                              }`}
                            >
                              {u.shortLabel}
                            </button>
                          ))}
                        </div>
                      </div>

                      {editError && (
                        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800">
                          {editError}
                        </div>
                      )}

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-bold text-[#526056] mb-1">
                            Farm Price (₹/{editShort})
                          </label>
                          <input
                            type="number"
                            step="any"
                            min="0.01"
                            value={editForm.price}
                            onChange={(e) =>
                              setEditForm({ ...editForm, price: e.target.value })
                            }
                            className="w-full min-h-10 px-3 rounded-xl bg-white border border-[#D8D2C5] text-xs font-bold text-[#163020]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-[#526056] mb-1">
                            Market Price (₹/{editShort})
                          </label>
                          <input
                            type="number"
                            step="any"
                            min="0.01"
                            value={editForm.retailPrice}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                retailPrice: e.target.value,
                              })
                            }
                            className="w-full min-h-10 px-3 rounded-xl bg-white border border-[#D8D2C5] text-xs font-bold text-[#163020]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-[#526056] mb-1">
                            Stock ({editShort})
                          </label>
                          <input
                            type="number"
                            step="any"
                            min="0"
                            value={editForm.stock}
                            onChange={(e) =>
                              setEditForm({ ...editForm, stock: e.target.value })
                            }
                            className="w-full min-h-10 px-3 rounded-xl bg-white border border-[#D8D2C5] text-xs font-bold text-[#163020]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-[#526056] mb-1">
                            Min Order
                          </label>
                          <div className="flex gap-1">
                            <input
                              type="number"
                              step="any"
                              min="0.01"
                              value={editForm.minOrder}
                              onChange={(e) =>
                                setEditForm({
                                  ...editForm,
                                  minOrder: e.target.value,
                                })
                              }
                              className="w-full min-w-0 min-h-10 px-2.5 rounded-xl bg-white border border-[#D8D2C5] text-xs font-bold text-[#163020]"
                            />
                            <select
                              value={editForm.minOrderUnit}
                              onChange={(e) =>
                                handleEditMinUnitChange(e.target.value)
                              }
                              className="w-20 min-h-10 px-1.5 rounded-xl bg-white border border-[#D8D2C5] text-[11px] font-bold text-[#163020]"
                            >
                              {UNIT_LIST.map((u) => (
                                <option key={u.id} value={u.id}>
                                  {u.shortLabel}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="text-[#526056] font-semibold">
                          Saves as:{' '}
                          <strong className="text-[#163020]">
                            ₹{formatNum(editPreviewKg)}/kg • Stock{' '}
                            {formatWeightSmart(editPreviewStockKg)} • Min{' '}
                            {formatWeightSmart(editPreviewMinKg)}
                          </strong>
                        </span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingCropId(null)}
                            className="min-h-9 px-3 rounded-xl bg-white border border-[#D8D2C5] text-xs font-bold text-[#526056] cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={savingEdit}
                            onClick={() => handleSaveInlineEdit(c)}
                            className="min-h-9 px-4 rounded-xl bg-[#163020] hover:bg-emerald-950 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                          >
                            {savingEdit ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Save className="w-3.5 h-3.5" />
                            )}
                            Save Changes
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}