import { useEffect, useState } from 'react'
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
} from 'lucide-react'

const ORDER_STEPS = [
  'Order Placed',
  'Packed at Farm',
  'Out for Delivery',
  'Delivered',
]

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
        farmer_name: prev.farmer_name || profile.farm_name || profile.full_name || '',
        farmer_phone: prev.farmer_phone || profile.phone || '',
      }))
    }
  }, [profile])

  if (!isFarmer) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-10 max-w-lg mx-auto text-center space-y-3 shadow-xs">
        <Lock className="w-10 h-10 text-emerald-700 mx-auto" />
        <h2 className="text-xl font-extrabold text-slate-900">
          Farmer Account Required
        </h2>
        <p className="text-sm text-slate-600">
          Only registered Farmers (or Admins) can upload crop photos and manage
          farm dispatches. Sign up as a Farmer to unlock this dashboard.
        </p>
        {!sessionUser && (
          <button
            onClick={() => setShowAuthModal(true)}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer"
          >
            Login / Register as Farmer
          </button>
        )}
      </div>
    )
  }

  // Upload photo directly to Supabase Storage (crop-images bucket)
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

  const visibleCrops = isAdmin
    ? crops
    : crops.filter((c) => c.farmer_id === sessionUser?.id)

  const incomingOrders = isAdmin
    ? orders
    : orders.filter((o) => o.farmer_id === sessionUser?.id)

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          {t.farmerTitle}
        </h1>
        <p className="text-slate-600 text-sm mt-1">{t.farmerSub}</p>
      </div>

      {/* ADD NEW CROP FORM WITH DIRECT PHOTO UPLOAD */}
      <form
        onSubmit={handleSubmitCrop}
        className="bg-white rounded-3xl border border-emerald-100 p-6 shadow-xs space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h2 className="text-lg font-extrabold text-emerald-800 flex items-center gap-2">
            <Plus className="w-5 h-5" />
            {t.addNewCrop}
          </h2>
          <button
            type="button"
            onClick={handleCaptureGps}
            className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5" />
            {t.captureGps} ({form.latitude}, {form.longitude})
          </button>
        </div>

        {/* Camera / Gallery Photo Uploader */}
        <div className="p-4 rounded-2xl bg-emerald-50/70 border border-dashed border-emerald-300 flex flex-col sm:flex-row items-center gap-4">
          <div className="w-28 h-24 rounded-xl bg-white border border-emerald-200 overflow-hidden flex items-center justify-center shrink-0">
            {form.image_url ? (
              <img
                src={form.image_url}
                alt="Crop preview"
                className="w-full h-full object-cover"
              />
            ) : (
              <Camera className="w-8 h-8 text-emerald-400" />
            )}
          </div>

          <div className="flex-1 text-center sm:text-left space-y-1.5">
            <div className="font-bold text-sm text-emerald-900">
              Upload Real Harvest Photo (Phone Camera or Gallery)
            </div>
            <p className="text-xs text-slate-600">
              Listings with real farm photos get 3x more direct orders. Images
              are auto-compressed for fast loading on rural networks.
            </p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
              <label className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs">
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
                <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                  <CheckCircle className="w-4 h-4" /> Photo Ready
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Crop Details Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <input
            required
            placeholder={t.farmerName}
            value={form.farmer_name}
            onChange={(e) => setForm({ ...form, farmer_name: e.target.value })}
            className="px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
          />
          <input
            required
            placeholder={t.farmerPhone}
            value={form.farmer_phone}
            onChange={(e) => setForm({ ...form, farmer_phone: e.target.value })}
            className="px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
          />
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-white"
          >
            <option value="Spices">{t.Spices}</option>
            <option value="Grains">{t.Grains}</option>
            <option value="Fruits">{t.Fruits}</option>
            <option value="Vegetables">{t.Vegetables}</option>
          </select>

          <input
            required
            placeholder={t.cropNameEn}
            value={form.crop_name}
            onChange={(e) => setForm({ ...form, crop_name: e.target.value })}
            className="px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
          />
          <input
            placeholder={t.cropNameGu}
            value={form.crop_name_gu}
            onChange={(e) => setForm({ ...form, crop_name_gu: e.target.value })}
            className="px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
          />
          <input
            placeholder={t.cropNameHi}
            value={form.crop_name_hi}
            onChange={(e) => setForm({ ...form, crop_name_hi: e.target.value })}
            className="px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
          />

          <input
            required
            type="number"
            min="1"
            placeholder={t.farmPriceKg}
            value={form.price_per_kg}
            onChange={(e) => setForm({ ...form, price_per_kg: e.target.value })}
            className="px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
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
            className="px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              required
              type="number"
              min="1"
              placeholder="Stock (kg)"
              value={form.stock_kg}
              onChange={(e) => setForm({ ...form, stock_kg: e.target.value })}
              className="px-3 py-2.5 border border-slate-200 rounded-xl text-sm"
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
              className="px-3 py-2.5 border border-slate-200 rounded-xl text-sm"
            />
          </div>

          <select
            value={form.farming_method}
            onChange={(e) =>
              setForm({ ...form, farming_method: e.target.value })
            }
            className="px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-white"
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
            className="px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
          />

          <div>
            <input
              type="date"
              title="Next Harvest Date"
              value={form.next_harvest_date}
              onChange={(e) =>
                setForm({ ...form, next_harvest_date: e.target.value })
              }
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
            />
          </div>

          <input
            required
            placeholder={t.district}
            value={form.district}
            onChange={(e) => setForm({ ...form, district: e.target.value })}
            className="px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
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
            className="px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-white"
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
            className="px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
          />
        </div>

        <textarea
          rows={2}
          placeholder={t.description}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-700">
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
            className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow cursor-pointer disabled:opacity-60"
          >
            {submitting ? 'Submitting...' : t.submitCrop}
          </button>
        </div>
      </form>

      {/* INCOMING ORDERS DISPATCH PANEL */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
          <Truck className="w-5 h-5 text-emerald-700" />
          {t.incomingOrders} ({incomingOrders.length})
        </h2>

        {incomingOrders.length === 0 ? (
          <p className="text-sm text-slate-500">
            No incoming farm orders yet. Once a customer places an order, you
            can update packing & delivery status right here.
          </p>
        ) : (
          <div className="space-y-3">
            {incomingOrders.map((o) => (
              <div
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-100"
              >
                <div className="space-y-0.5">
                  <div className="font-bold text-slate-900 text-sm">
                    {o.crop_name} — {o.quantity_kg} kg{' '}
                    <span className="text-emerald-700">(₹{o.total_price})</span>
                  </div>
                  <div className="text-xs text-slate-600">
                    Buyer: <strong>{o.consumer_name}</strong> ({o.consumer_phone}) •{' '}
                    <strong>{o.fulfillment_type || 'Scheduled Delivery'}</strong>
                  </div>
                  <div className="text-xs text-slate-500">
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
                      className="px-3 py-1.5 rounded-lg bg-green-600 hover:bg-green-700 text-white text-xs font-bold flex items-center gap-1"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Buyer
                    </a>
                  )}

                  <select
                    value={o.order_status}
                    onChange={(e) =>
                      handleUpdateOrderStatus(o.id, e.target.value)
                    }
                    className="px-3 py-1.5 rounded-lg border border-emerald-300 bg-white text-xs font-bold text-emerald-800"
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
      </div>

      {/* MY LISTED CROPS TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <h2 className="text-lg font-extrabold text-slate-900 mb-4 flex items-center gap-2">
          <Package className="w-5 h-5 text-emerald-700" />
          {t.myListedCrops} ({visibleCrops.length})
        </h2>

        {visibleCrops.length === 0 ? (
          <p className="text-sm text-slate-500">
            You haven't listed any crops yet. Add your first harvest above!
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="p-3">Harvest</th>
                  <th className="p-3">Location</th>
                  <th className="p-3">Farm Price</th>
                  <th className="p-3">Stock</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Delete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleCrops.map((c) => (
                  <tr key={c.id}>
                    <td className="p-3">
                      <div className="flex items-center gap-2.5">
                        {c.image_url ? (
                          <img
                            src={c.image_url}
                            alt={c.crop_name}
                            className="w-10 h-10 rounded-lg object-cover border border-slate-200"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center text-lg">
                            🌱
                          </div>
                        )}
                        <div>
                          <div className="font-bold text-slate-900">
                            {getLocalizedCropName(c, lang)}
                          </div>
                          <div className="text-xs text-slate-500">
                            {c.farming_method || c.quality_grade}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="p-3 text-xs text-slate-600">
                      {c.village}, {c.taluka}
                    </td>
                    <td className="p-3 font-bold text-emerald-700">
                      ₹{c.price_per_kg}/kg
                    </td>
                    <td className="p-3 font-semibold">{c.stock_kg} kg</td>
                    <td className="p-3">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          c.approval_status === 'Approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : c.approval_status === 'Pending'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {c.approval_status}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => handleDeleteCrop(c.id)}
                        className="text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg cursor-pointer"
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
      </div>
    </div>
  )
}