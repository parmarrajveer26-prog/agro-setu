import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useApp } from '../context/AppContext'
import { AREA_COORDS, getLocalizedCropName } from '../translations'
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
}

// Compresses large phone photos to fast ~150KB JPEGs before uploading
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
    setShowAuthModal,
    crops,
    orders,
    lang,
    t,
    fetchAllData,
    notify,
  } = useApp()

  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Live Bulk Offers State
  const [bulkOffers, setBulkOffers] = useState([])
  const [loadingOffers, setLoadingOffers] = useState(false)
  const [counteringId, setCounteringId] = useState(null)
  const [counterPrice, setCounterPrice] = useState('')
  const [counterNote, setCounterNote] = useState('')
  const [updatingOfferId, setUpdatingOfferId] = useState(null)

  const todayStr = new Date().toISOString().split('T')[0]

  const [form, setForm] = useState({
    farmer_name: '',
    farmer_phone: '',
    crop_name: '',
    crop_name_gu: '',
    crop_name_hi: '',
    category: 'Fruits',
    price_per_kg: '',
    retail_price_per_kg: '',
    stock_kg: '',
    min_order_kg: 1,
    quality_grade: 'Grade A - Farm Fresh',
    farming_method: 'Natural / Zero-Chemical',
    next_harvest_date: todayStr,
    district: 'Surendranagar',
    taluka: 'Chuda',
    village: '',
    latitude: 22.4828,
    longitude: 71.6852,
    image_url: '',
    description: '',
    pickup_available: true,
    delivery_available: true,
  })

  useEffect(() => {
    if (profile) {
      setForm((prev) => ({
        ...prev,
        farmer_name:
          prev.farmer_name ||
          profile.business_name ||
          profile.farm_name ||
          profile.full_name ||
          '',
        farmer_phone: prev.farmer_phone || profile.phone || '',
      }))
    }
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

  if (!isFarmer) {
    return (
      <div className="bg-white rounded-3xl border border-[#E8E3DA] p-10 max-w-lg mx-auto text-center space-y-3 shadow-xs">
        <Lock className="w-10 h-10 text-[#163020] mx-auto" />
        <h2 className="font-editorial text-2xl font-extrabold text-[#163020]">
          Farmer Studio Restricted
        </h2>
        <p className="text-sm text-[#526056]">
          Only registered Farmers (or Admins) can list harvests, manage bulk
          offers, and update farm dispatches.
        </p>
        {!sessionUser && (
          <button
            type="button"
            onClick={() => setShowAuthModal(true)}
            className="min-h-11 px-6 rounded-xl bg-[#163020] hover:bg-emerald-950 text-white font-bold text-sm cursor-pointer"
          >
            Sign In as Farmer
          </button>
        )}
      </div>
    )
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

  const handleCaptureGps = () => {
    if (!navigator.geolocation) {
      notify('GPS not available on this device.', 'error')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          latitude: Number(pos.coords.latitude.toFixed(5)),
          longitude: Number(pos.coords.longitude.toFixed(5)),
        }))
        notify('Live Farm GPS coordinates captured!')
      },
      () => notify('GPS permission denied. Using selected taluka.', 'error')
    )
  }

  const handleSubmitCrop = async (e) => {
    e.preventDefault()
    setSubmitting(true)

    const areaPreset = AREA_COORDS[form.taluka] || AREA_COORDS.Chuda

    const { error } = await supabase.from('crops').insert([
      {
        farmer_id: sessionUser.id,
        farmer_name: form.farmer_name.trim(),
        farmer_phone: form.farmer_phone.trim(),
        crop_name: form.crop_name.trim(),
        crop_name_gu: form.crop_name_gu.trim() || form.crop_name.trim(),
        crop_name_hi: form.crop_name_hi.trim() || form.crop_name.trim(),
        category: form.category,
        price_per_kg: Number(form.price_per_kg),
        retail_price_per_kg: Number(form.retail_price_per_kg),
        stock_kg: Number(form.stock_kg),
        min_order_kg: Number(form.min_order_kg || 1),
        quality_grade: form.quality_grade,
        farming_method: form.farming_method,
        next_harvest_date: form.next_harvest_date || todayStr,
        district: form.district.trim(),
        taluka: form.taluka,
        village: form.village.trim(),
        latitude: Number(form.latitude || areaPreset.lat),
        longitude: Number(form.longitude || areaPreset.lon),
        image_url: form.image_url || null,
        description: form.description.trim(),
        pickup_available: form.pickup_available,
        delivery_available: form.delivery_available,
        approval_status: 'Pending',
      },
    ])

    setSubmitting(false)
    if (error) {
      notify('Could not submit crop: ' + error.message, 'error')
      return
    }

    notify('Crop submitted! Approve it in the Admin panel to publish live.')
    setForm((prev) => ({
      ...prev,
      crop_name: '',
      crop_name_gu: '',
      crop_name_hi: '',
      price_per_kg: '',
      retail_price_per_kg: '',
      stock_kg: '',
      min_order_kg: 1,
      village: '',
      image_url: '',
      description: '',
    }))
    fetchAllData()
  }

  const handleDeleteCrop = async (id) => {
    const { error } = await supabase.from('crops').delete().eq('id', id)
    if (error) {
      notify(error.message, 'error')
      return
    }
    notify('Crop listing deleted.')
    fetchAllData()
  }

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    const { error } = await supabase
      .from('orders')
      .update({ order_status: newStatus })
      .eq('id', orderId)

    if (error) {
      notify(error.message, 'error')
      return
    }
    notify(`Order updated to "${newStatus}"!`)
    fetchAllData()
  }

  const handleOfferDecision = async (offer, status, customPrice = null, note = '') => {
    setUpdatingOfferId(offer.id)
    const payload = {
      status,
      farmer_note: note.trim() || null,
      updated_at: new Date().toISOString(),
    }
    if (status === 'Countered') {
      payload.counter_price_per_kg = Number(customPrice)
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

    notify(`Bulk offer marked as ${status}!`)
    setCounteringId(null)
    setCounterPrice('')
    setCounterNote('')
    fetchBulkOffers()
  }

  const visibleCrops = isAdmin
    ? crops
    : crops.filter((c) => c.farmer_id === sessionUser?.id)

  const incomingOrders = isAdmin
    ? orders
    : orders.filter((o) => o.farmer_id === sessionUser?.id)

  const inputClass =
    'w-full min-h-11 px-3.5 bg-white border border-[#D8D2C5] rounded-xl text-sm text-[#163020] outline-none focus:border-[#163020]'

  return (
    <div className="space-y-8 pb-20 md:pb-6">
      {/* Studio Header */}
      <section className="bg-[#163020] text-[#FAF8F5] rounded-3xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#D96B27]">
            Agro Setu Farmer Studio
          </span>
          <h1 className="font-editorial text-2xl sm:text-4xl font-extrabold mt-1">
            {t.farmerTitle}
          </h1>
          <p className="text-[#D8E2DC] text-xs sm:text-sm mt-1">{t.farmerSub}</p>
        </div>

        <div className="flex gap-3">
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
            No wholesale bids yet. List <strong>20+ kg</strong> of stock below
            to appear automatically on the Bulk Trade Exchange.
          </p>
        ) : (
          <div className="space-y-3">
            {bulkOffers.map((offer) => {
              const isCountering = counteringId === offer.id
              const busy = updatingOfferId === offer.id
              return (
                <div
                  key={offer.id}
                  className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA] space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[#163020]">
                          {offer.crop_name} — {offer.quantity_kg} kg @ ₹
                          {offer.offered_price_per_kg}/kg
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                            OFFER_BADGE[offer.status] || 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {offer.status}
                        </span>
                      </div>
                      <div className="text-xs text-[#526056]">
                        Buyer: <strong className="text-[#163020]">{offer.buyer_name}</strong>
                        {offer.buyer_business ? ` (${offer.buyer_business})` : ''}
                        {offer.buyer_phone ? ` • ${offer.buyer_phone}` : ''}
                      </div>
                      <div className="text-xs font-extrabold text-[#1E3A5F]">
                        Total Bid Value: ₹{offer.total_offer_amount}
                        {offer.status === 'Countered' && offer.counter_price_per_kg
                          ? ` • Your Counter: ₹${offer.counter_price_per_kg}/kg`
                          : ''}
                      </div>
                      {offer.buyer_note && (
                        <p className="text-xs text-[#526056] italic pt-0.5">
                          Buyer note: "{offer.buyer_note}"
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {offer.buyer_phone && (
                        <a
                          href={`https://wa.me/91${offer.buyer_phone.replace(/\D/g, '')}?text=${encodeURIComponent(
                            `Namaste ${offer.buyer_name}! Regarding your Agro Setu bulk offer for ${offer.crop_name} (${offer.quantity_kg} kg @ ₹${offer.offered_price_per_kg}/kg).`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="min-h-9 px-3 rounded-xl bg-[#163020] hover:bg-emerald-950 text-white text-xs font-bold flex items-center gap-1"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          WhatsApp
                        </a>
                      )}

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleOfferDecision(offer, 'Accepted')}
                        className="min-h-9 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-60"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Accept
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setCounteringId(isCountering ? null : offer.id)
                          setCounterPrice(String(offer.offered_price_per_kg))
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
                    </div>
                  </div>

                  {isCountering && (
                    <div className="pt-3 border-t border-[#E8E3DA] flex flex-wrap items-center gap-2">
                      <input
                        type="number"
                        min="1"
                        placeholder="Counter ₹/kg"
                        value={counterPrice}
                        onChange={(e) => setCounterPrice(e.target.value)}
                        className="w-32 min-h-10 px-3 rounded-xl bg-white border border-[#D8D2C5] text-xs font-bold"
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
                        Send Counter
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* ADD NEW CROP FORM */}
      <form
        onSubmit={handleSubmitCrop}
        className="bg-white rounded-3xl border border-[#E8E3DA] p-5 sm:p-6 shadow-xs space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E3DA] pb-3.5">
          <h2 className="font-editorial text-xl font-extrabold text-[#163020] flex items-center gap-2">
            <Plus className="w-5 h-5 text-[#D96B27]" />
            {t.addNewCrop}
          </h2>
          <button
            type="button"
            onClick={handleCaptureGps}
            className="min-h-10 px-3.5 rounded-xl bg-[#EFECE6] hover:bg-[#E8E3DA] text-[#163020] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5 text-[#D96B27]" />
            {t.captureGps} ({form.latitude}, {form.longitude})
          </button>
        </div>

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
              Listings with real farm photos get 3x more direct orders. Images
              are auto-compressed for fast rural uploads.
            </p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
              <label className="min-h-10 px-4 rounded-xl bg-[#163020] hover:bg-emerald-950 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs">
                {uploadingPhoto ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Compressing & Uploading...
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

        {/* Crop Details Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <input
            required
            placeholder={t.farmerName}
            value={form.farmer_name}
            onChange={(e) => setForm({ ...form, farmer_name: e.target.value })}
            className={inputClass}
          />
          <input
            required
            placeholder={t.farmerPhone}
            value={form.farmer_phone}
            onChange={(e) => setForm({ ...form, farmer_phone: e.target.value })}
            className={inputClass}
          />
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className={inputClass}
          >
            <option value="Spices">{t.Spices || 'Spices'}</option>
            <option value="Grains">{t.Grains || 'Grains'}</option>
            <option value="Fruits">{t.Fruits || 'Fruits'}</option>
            <option value="Vegetables">{t.Vegetables || 'Vegetables'}</option>
            <option value="Dairy">{t.Dairy || 'Dairy'}</option>
          </select>

          <input
            required
            placeholder={t.cropNameEn}
            value={form.crop_name}
            onChange={(e) => setForm({ ...form, crop_name: e.target.value })}
            className={inputClass}
          />
          <input
            placeholder={t.cropNameGu}
            value={form.crop_name_gu}
            onChange={(e) => setForm({ ...form, crop_name_gu: e.target.value })}
            className={inputClass}
          />
          <input
            placeholder={t.cropNameHi}
            value={form.crop_name_hi}
            onChange={(e) => setForm({ ...form, crop_name_hi: e.target.value })}
            className={inputClass}
          />

          <input
            required
            type="number"
            min="1"
            placeholder={t.farmPriceKg}
            value={form.price_per_kg}
            onChange={(e) => setForm({ ...form, price_per_kg: e.target.value })}
            className={inputClass}
          />
          <input
            required
            type="number"
            min="1"
            placeholder={t.marketPriceKg}
            value={form.retail_price_per_kg}
            onChange={(e) =>
              setForm({ ...form, retail_price_per_kg: e.target.value })
            }
            className={inputClass}
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              required
              type="number"
              min="1"
              placeholder="Stock kg (20+ Bulk)"
              value={form.stock_kg}
              onChange={(e) => setForm({ ...form, stock_kg: e.target.value })}
              className={inputClass}
            />
            <input
              type="number"
              min="1"
              placeholder="Min kg"
              title="Minimum order quantity in kg"
              value={form.min_order_kg}
              onChange={(e) =>
                setForm({ ...form, min_order_kg: e.target.value })
              }
              className={inputClass}
            />
          </div>

          <select
            value={form.farming_method}
            onChange={(e) =>
              setForm({ ...form, farming_method: e.target.value })
            }
            className={inputClass}
          >
            <option value="Natural / Zero-Chemical">Natural / Zero-Chemical</option>
            <option value="Certified Organic">Certified Organic</option>
            <option value="Desi / Traditional">Desi / Traditional</option>
            <option value="Conventional Farm Fresh">Conventional Farm Fresh</option>
          </select>

          <input
            placeholder={t.qualityGrade}
            value={form.quality_grade}
            onChange={(e) =>
              setForm({ ...form, quality_grade: e.target.value })
            }
            className={inputClass}
          />

          <input
            type="date"
            title="Next Harvest Date"
            value={form.next_harvest_date}
            onChange={(e) =>
              setForm({ ...form, next_harvest_date: e.target.value })
            }
            className={inputClass}
          />

          <input
            required
            placeholder={t.district}
            value={form.district}
            onChange={(e) => setForm({ ...form, district: e.target.value })}
            className={inputClass}
          />
          <select
            value={form.taluka}
            onChange={(e) => {
              const taluka = e.target.value
              const coords = AREA_COORDS[taluka]
              setForm({
                ...form,
                taluka,
                latitude: coords ? coords.lat : form.latitude,
                longitude: coords ? coords.lon : form.longitude,
              })
            }}
            className={inputClass}
          >
            {Object.keys(AREA_COORDS).map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
          <input
            required
            placeholder={t.village}
            value={form.village}
            onChange={(e) => setForm({ ...form, village: e.target.value })}
            className={inputClass}
          />
        </div>

        <textarea
          rows={2}
          placeholder={t.description}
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
            disabled={submitting || uploadingPhoto}
            className="min-h-12 px-7 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white font-bold text-sm shadow-xs cursor-pointer disabled:opacity-60"
          >
            {submitting ? 'Submitting...' : t.submitCrop}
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
            can update packing & delivery status right here.
          </p>
        ) : (
          <div className="space-y-3">
            {incomingOrders.map((o) => (
              <div
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA]"
              >
                <div className="space-y-0.5">
                  <div className="font-bold text-[#163020] text-sm">
                    {o.crop_name} — {o.quantity_kg} kg{' '}
                    <span className="text-[#D96B27]">(₹{o.total_price})</span>
                  </div>
                  <div className="text-xs text-[#526056]">
                    Buyer: <strong className="text-[#163020]">{o.consumer_name}</strong> ({o.consumer_phone}) •{' '}
                    <strong>{o.fulfillment_type || 'Scheduled Delivery'}</strong>
                  </div>
                  <div className="text-xs text-[#526056]">
                    Address: {o.delivery_address} • Payment: {o.payment_mode}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {o.consumer_phone && (
                    <a
                      href={`https://wa.me/91${o.consumer_phone.replace(/\D/g, '')}?text=${encodeURIComponent(
                        `Hello ${o.consumer_name}! Update from Agro Setu: Your order for ${o.crop_name} (${o.quantity_kg} kg) is currently "${o.order_status}".`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="min-h-10 px-3.5 rounded-xl bg-[#163020] hover:bg-emerald-950 text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Buyer
                    </a>
                  )}

                  <select
                    value={o.order_status}
                    onChange={(e) =>
                      handleUpdateOrderStatus(o.id, e.target.value)
                    }
                    className="min-h-10 px-3 rounded-xl border border-[#D8D2C5] bg-white text-xs font-bold text-[#163020]"
                  >
                    {ORDER_STEPS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* MY LISTED CROPS TABLE */}
      <section className="bg-white rounded-3xl border border-[#E8E3DA] p-5 sm:p-6 shadow-xs">
        <h2 className="font-editorial text-xl font-extrabold text-[#163020] mb-4 flex items-center gap-2">
          <Package className="w-5 h-5 text-[#D96B27]" />
          {t.myListedCrops} ({visibleCrops.length})
        </h2>

        {visibleCrops.length === 0 ? (
          <p className="text-sm text-[#526056]">
            You haven't listed any crops yet. Add your first harvest above!
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF8F5] text-[#526056] text-xs uppercase border-b border-[#E8E3DA]">
                <tr>
                  <th className="p-3">Harvest</th>
                  <th className="p-3">Location</th>
                  <th className="p-3">Farm Price</th>
                  <th className="p-3">Stock</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E3DA]">
                {visibleCrops.map((c) => (
                  <tr key={c.id}>
                    <td className="p-3">
                      <div className="flex items-center gap-2.5">
                        {c.image_url ? (
                          <img
                            src={c.image_url}
                            alt={c.crop_name}
                            className="w-10 h-10 rounded-xl object-cover border border-[#E8E3DA]"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-[#EFECE6] flex items-center justify-center text-lg">
                            🌱
                          </div>
                        )}
                        <div>
                          <div className="font-bold text-[#163020]">
                            {getLocalizedCropName(c, lang)}
                          </div>
                          <div className="text-xs text-[#526056]">
                            {c.farming_method || c.quality_grade}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="p-3 text-xs text-[#526056]">
                      {c.village}, {c.taluka}
                    </td>
                    <td className="p-3 font-bold text-[#163020]">
                      ₹{c.price_per_kg}/kg
                    </td>
                    <td className="p-3">
                      <div className="font-semibold text-[#163020]">
                        {c.stock_kg} kg
                      </div>
                      {Number(c.stock_kg) >= 20 && (
                        <span className="inline-block text-[10px] font-extrabold text-[#1E3A5F] bg-blue-50 px-2 py-0.5 rounded-full mt-0.5">
                          Bulk Eligible
                        </span>
                      )}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          c.approval_status === 'Approved'
                            ? 'bg-emerald-100 text-emerald-900'
                            : c.approval_status === 'Pending'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {c.approval_status}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteCrop(c.id)}
                        className="text-rose-600 hover:bg-rose-50 p-2 rounded-xl cursor-pointer"
                        title={t.delete}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}