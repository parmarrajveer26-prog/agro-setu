import { useEffect, useMemo, useState } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useParams,
  useNavigate,
} from 'react-router-dom'
import { AppProvider, useApp } from './context/AppContext'
import { useRealtimeSync } from './hooks/useRealtimeSync'
import Navbar from './components/Navbar'
import AuthModal from './components/AuthModal'
import OnboardingModal from './components/OnboardingModal'
import CartDrawer from './components/CartDrawer'
import CropCard from './components/CropCard'
import FairShareBar from './components/FairShareBar'
import FieldPulseStrip from './components/FieldPulseStrip'
import FollowFarmButton from './components/FollowFarmButton'
import MarketPage from './pages/MarketPage'
import BulkTradePage from './pages/BulkTradePage'
import FarmerDashboard from './pages/FarmerDashboard'
import OrdersPage from './pages/OrdersPage'
import PassportPage from './pages/PassportPage'
import { getDistanceKm, getLocalizedCropName } from './translations'
import { cleanPhone } from './utils/geo'
import { CROP_CATEGORIES, CATEGORY_STYLE } from './utils/cropCatalog'
import {
  getBatchCode,
  getDropProgress,
  getFreshnessInfo,
} from './utils/freshness'
import {
  UNIT_LIST,
  getUnitShortLabel,
  toKg,
  fromKg,
  priceFromPerKg,
  formatNum,
  formatWeightSmart,
  getPriceTiers,
  getWholesalePricePerKg,
  getBulkMoqKg,
  round2,
} from './utils/units'
import { supabase } from './supabaseClient'
import {
  Sprout,
  MapPin,
  ShoppingBag,
  ShieldCheck,
  Truck,
  Navigation,
  Plus,
  CheckCircle,
  XCircle,
  Lock,
  ArrowLeft,
  Store,
  Calendar,
  Leaf,
  Share2,
  Star,
  Building2,
  BadgeCheck,
  MessageCircle,
  Search,
  Loader2,
  RotateCcw,
  Ban,
  Check,
  QrCode,
  Clock,
  Flame,
} from 'lucide-react'

// ---------------- HOME FRESH PAGE (LIVE PULSE + FAIR DAYS + HARVEST DROPS) ----------------
function HomePage() {
  const { t, lang, crops, userLoc, dataLoading } = useApp()
  const [selectedCategory, setSelectedCategory] = useState('All')

  const liveDrops = useMemo(() => {
    return crops
      .filter((c) => {
        if (c.approval_status !== 'Approved') return false
        const d = getDropProgress(c)
        return d.isDrop && !d.isClosed && Number(c.stock_kg) > 0
      })
      .map((c) => ({
        ...c,
        distanceKm: getDistanceKm(
          userLoc.lat,
          userLoc.lon,
          c.latitude,
          c.longitude
        ),
      }))
      .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999))
      .slice(0, 3)
  }, [crops, userLoc])

  const nearbyCrops = useMemo(() => {
    return crops
      .filter((c) => c.approval_status === 'Approved')
      .filter(
        (c) =>
          selectedCategory === 'All' ||
          (c.category || '').toLowerCase() === selectedCategory.toLowerCase()
      )
      .map((c) => ({
        ...c,
        distanceKm: getDistanceKm(
          userLoc.lat,
          userLoc.lon,
          c.latitude,
          c.longitude
        ),
      }))
      .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999))
      .slice(0, 6)
  }, [crops, userLoc, selectedCategory])

  return (
    <div className="space-y-8 pb-20 md:pb-6">
      {/* Editorial Hero */}
      <section className="bg-[#163020] text-[#FAF8F5] rounded-3xl p-6 sm:p-11 shadow-sm relative overflow-hidden">
        <span className="inline-flex items-center gap-1.5 bg-white/10 border border-white/20 text-[#FAF8F5] text-xs font-bold px-3 py-1 rounded-full">
          <Sprout className="w-3.5 h-3.5 text-[#D96B27]" />
          {t.heroBadge}
        </span>

        <h1 className="font-editorial text-3xl sm:text-5xl font-extrabold mt-4 max-w-3xl leading-tight">
          {t.heroTitle}
        </h1>
        <p className="text-[#D8E2DC] mt-3 max-w-2xl text-sm sm:text-base">
          {t.heroSub}
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/market"
            className="min-h-12 px-6 py-3 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white font-bold text-sm flex items-center gap-2 shadow-xs"
          >
            <MapPin className="w-4 h-4" />
            {t.btnExplore}
          </Link>
          <Link
            to="/bulk"
            className="min-h-12 px-6 py-3 rounded-xl bg-[#1E3A5F] hover:bg-slate-900 text-white font-bold text-sm flex items-center gap-2 border border-white/15"
          >
            <Building2 className="w-4 h-4" />
            {t.navBulk || 'Bulk Trade'}
          </Link>
          <Link
            to="/farmer"
            className="min-h-12 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white font-semibold text-sm flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            {t.btnSell}
          </Link>
        </div>
      </section>

      {/* LIVE 24h MORNING FIELD PULSE & FAIR DAY MARKET FEED */}
      <FieldPulseStrip />

      {/* LIVE HARVEST DROPS SPOTLIGHT */}
      {liveDrops.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#D96B27]">
                <Flame className="w-3.5 h-3.5" />
                {lang === 'gu'
                  ? 'ઝીરો-વેસ્ટ પ્રિ-બુકિંગ'
                  : lang === 'hi'
                  ? 'ज़ीरो-वेस्ट प्री-बुकिंग'
                  : 'Zero-Waste Pre-Booking'}
              </span>
              <h2 className="font-editorial text-2xl sm:text-3xl font-extrabold text-[#163020] mt-0.5">
                {lang === 'gu'
                  ? 'લાઈવ હાર્વેસ્ટ ડ્રોપ્સ'
                  : lang === 'hi'
                  ? 'लाइव हार्वेस्ट ड्रॉप्स'
                  : 'Live Harvest Drops'}
              </h2>
              <p className="text-xs text-[#526056] mt-0.5">
                {lang === 'gu'
                  ? 'ખેડૂત પાક ઉતારે તે પહેલાં બુક કરો — કુલ લક્ષ્ય પૂરું થતાં ડિલિવરી ફ્રી.'
                  : lang === 'hi'
                  ? 'किसान के तोड़ने से पहले प्री-बुक करें — सामूहिक लक्ष्य पूरा होने पर डिलीवरी मुफ़्त।'
                  : 'Pre-book before the farmer harvests — collective batch bookings unlock FREE delivery.'}
              </p>
            </div>
            <Link
              to="/market"
              className="text-sm font-bold text-[#D96B27] hover:underline"
            >
              {t.viewAll} →
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {liveDrops.map((crop) => (
              <CropCard key={crop.id} crop={crop} />
            ))}
          </div>
        </section>
      )}

      {/* Nearby Harvests Feed */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-extrabold text-[#163020]">
              {t.featuredTitle} • {userLoc.label}
            </h2>
            <p className="text-xs text-[#526056] mt-0.5">{t.sortNearest}</p>
          </div>
          <Link
            to="/market"
            className="text-sm font-bold text-[#D96B27] hover:underline"
          >
            {t.viewAll} →
          </Link>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {CROP_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 px-4 py-2 rounded-full text-xs font-bold border transition cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#163020] text-white border-[#163020]'
                  : 'bg-white text-[#526056] border-[#E8E3DA] hover:border-[#163020]'
              }`}
            >
              {cat === 'All' ? t.allCategories : t[cat] || cat}
            </button>
          ))}
        </div>

        {dataLoading ? (
          <div className="bg-white rounded-3xl border border-[#E8E3DA] py-12 text-center text-[#526056] text-sm">
            Loading fresh farm harvests...
          </div>
        ) : nearbyCrops.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#E8E3DA] py-12 text-center text-[#526056] text-sm">
            {t.noCropsFound}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {nearbyCrops.map((crop) => (
              <CropCard key={crop.id} crop={crop} />
            ))}
          </div>
        )}
      </section>

      {/* How It Works */}
      <section>
        <h2 className="font-editorial text-2xl font-extrabold text-[#163020] mb-4">
          {t.howItWorks}
        </h2>
        <div className="grid sm:grid-cols-3 gap-4">
          {[
            { icon: Navigation, title: t.step1Title, desc: t.step1Desc },
            { icon: ShoppingBag, title: t.step2Title, desc: t.step2Desc },
            { icon: Truck, title: t.step3Title, desc: t.step3Desc },
          ].map((s, idx) => (
            <div
              key={idx}
              className="bg-white p-5 rounded-3xl border border-[#E8E3DA] shadow-xs"
            >
              <div className="w-11 h-11 rounded-2xl bg-[#EFECE6] text-[#163020] flex items-center justify-center mb-3">
                <s.icon className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base text-[#163020]">{s.title}</h3>
              <p className="text-xs text-[#526056] mt-1.5 leading-relaxed">
                {s.desc}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

// ---------------- SHAREABLE 3-UNIT CROP DETAIL + DROP TRACKER + FOLLOW FARM (/crop/:id) ----------------
function CropDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { crops, reviews, lang, t, userLoc, addToCart, notify, dataLoading } =
    useApp()
  const crop = crops.find((c) => c.id === id)
  const [unit, setUnit] = useState('kg')
  const [qtyInput, setQtyInput] = useState('1')

  useEffect(() => {
    if (crop) {
      const startMin = Math.max(1, round2(crop.min_order_kg || 1))
      setUnit('kg')
      setQtyInput(formatNum(startMin))
    }
  }, [crop?.id, crop?.min_order_kg])

  if (dataLoading && !crop) {
    return (
      <div className="bg-white rounded-3xl p-10 text-center border border-[#E8E3DA] text-sm text-[#526056]">
        Loading harvest details...
      </div>
    )
  }

  if (!crop) {
    return (
      <div className="bg-white rounded-3xl p-10 text-center border border-[#E8E3DA]">
        <p className="text-[#526056]">Crop listing not found.</p>
        <Link
          to="/market"
          className="text-[#163020] font-bold text-sm mt-3 inline-block underline"
        >
          ← Back to Near Farms
        </Link>
      </div>
    )
  }

  const dist = getDistanceKm(
    userLoc.lat,
    userLoc.lon,
    crop.latitude,
    crop.longitude
  )
  const cropReviews = reviews.filter((r) => r.crop_id === crop.id)
  const shareUrl = window.location.href
  const farmUrl = `/farm/${crop.farm_code || encodeURIComponent(crop.farmer_name)}`
  const passportUrl = `/passport/${crop.id}`
  const freshness = getFreshnessInfo(crop, lang)
  const batchCode = getBatchCode(crop)
  const drop = getDropProgress(crop)
  const minQtyKg = Math.max(1, round2(crop.min_order_kg || 1))
  const maxQtyKg = round2(crop.stock_kg || 0)
  const basePriceKg = round2(crop.price_per_kg)
  const retailPriceKg = round2(crop.retail_price_per_kg)
  const tiers = getPriceTiers(basePriceKg)
  const fallbackEmoji = CATEGORY_STYLE[crop.category]?.emoji || '🌱'

  const qtyKg = toKg(qtyInput, unit)
  const bulkMoqKg = getBulkMoqKg(maxQtyKg, minQtyKg)
  const qualifiesBulk = maxQtyKg >= 20 && qtyKg >= bulkMoqKg
  const effectivePriceKg = qualifiesBulk
    ? getWholesalePricePerKg(basePriceKg)
    : basePriceKg
  const shownUnitRate = priceFromPerKg(effectivePriceKg, unit)
  const shownRetailRate = priceFromPerKg(retailPriceKg, unit)
  const lineTotal = Math.round(qtyKg * effectivePriceKg)

  const reservedAfterOrder = round2(drop.reservedKg + Math.max(0, qtyKg))
  const previewAddPct =
    drop.targetKg > 0
      ? Math.min(
          100 - drop.fillPct,
          Math.round((Math.max(0, qtyKg) / drop.targetKg) * 100)
        )
      : 0
  const unlockedWithOrder =
    drop.isDrop && reservedAfterOrder >= drop.freeThresholdKg
  const kgStillNeededAfter = Math.max(
    0,
    round2(drop.freeThresholdKg - reservedAfterOrder)
  )

  const handleUnitChange = (nextUnit) => {
    if (nextUnit === unit) return
    const currentKg = toKg(qtyInput, unit) || minQtyKg
    setUnit(nextUnit)
    setQtyInput(formatNum(fromKg(currentKg, nextUnit)))
  }

  const handleAdd = () => {
    if (drop.isClosed) {
      notify('Pre-booking for this Harvest Drop has closed.', 'error')
      return
    }
    if (!Number.isFinite(qtyKg) || qtyKg < minQtyKg) {
      notify(`Minimum order is ${formatWeightSmart(minQtyKg, lang)}.`, 'error')
      return
    }
    if (qtyKg > maxQtyKg) {
      notify(
        `Only ${formatWeightSmart(maxQtyKg, lang)} available in stock.`,
        'error'
      )
      return
    }

    addToCart({ ...crop, price_per_kg: effectivePriceKg }, qtyKg, {
      isBulk: qualifiesBulk,
      replaceQty: true,
    })
  }

  return (
    <div className="space-y-6 pb-20 md:pb-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#163020] hover:underline cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="bg-white rounded-3xl border border-[#E8E3DA] shadow-xs overflow-hidden grid md:grid-cols-2">
        <div className="bg-[#EFECE6] min-h-72 flex items-center justify-center relative">
          {crop.image_url ? (
            <img
              src={crop.image_url}
              alt={crop.crop_name}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-8xl">{fallbackEmoji}</span>
          )}
          {dist != null && (
            <span className="absolute top-4 left-4 bg-[#163020] text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#D96B27]" /> {dist}{' '}
              {t.kmAway}
            </span>
          )}
          {freshness && (
            <span className="absolute bottom-4 left-4 bg-[#FAF8F5]/95 text-[#163020] border border-[#E8E3DA] text-xs font-extrabold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-xs">
              <Clock className="w-3.5 h-3.5 text-[#D96B27]" />
              {freshness.badge}
            </span>
          )}
        </div>

        <div className="p-6 sm:p-8 flex flex-col justify-between space-y-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="px-2.5 py-1 rounded-full bg-[#EFECE6] text-[#163020] text-xs font-bold">
                {t[crop.category] || crop.category} • {crop.quality_grade}
              </span>
              <div className="flex items-center gap-1.5">
                <Link
                  to={passportUrl}
                  className="px-3 py-1.5 rounded-lg bg-[#163020] hover:bg-emerald-950 text-[#FAF8F5] text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <QrCode className="w-3.5 h-3.5 text-[#D96B27]" />
                  Passport &amp; QR
                </Link>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Check out ${crop.crop_name} directly from ${crop.farmer_name} (₹${tiers.kg}/kg • ₹${tiers.man}/Man): ${shareUrl}`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-emerald-50 text-[#163020] text-xs font-bold inline-flex items-center gap-1"
                >
                  <Share2 className="w-3.5 h-3.5" /> Share
                </a>
              </div>
            </div>

            <h1 className="font-editorial text-2xl sm:text-3xl font-extrabold text-[#163020] mt-3">
              {getLocalizedCropName(crop, lang)}
            </h1>
            <p className="text-sm text-[#526056] mt-2">{crop.description}</p>

            {drop.isDrop && (
              <div className="mt-4 p-4 rounded-2xl bg-orange-50/75 border border-[#D96B27]/40 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#D96B27]">
                    <Flame className="w-4 h-4" />
                    Scheduled Harvest Drop
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                      drop.isClosed
                        ? 'bg-slate-800 text-white'
                        : 'bg-[#163020] text-[#FAF8F5]'
                    }`}
                  >
                    <Clock className="w-3 h-3 text-[#D96B27]" />
                    {drop.isClosed
                      ? 'Pre-Booking Closed'
                      : drop.timeLeftLabel
                      ? `Closes in ${drop.timeLeftLabel}`
                      : 'Pre-Booking Open'}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-extrabold text-[#163020]">
                    <span>
                      {formatNum(drop.reservedKg)} / {formatNum(drop.targetKg)}{' '}
                      kg reserved
                    </span>
                    <span className="text-[#D96B27]">{drop.fillPct}%</span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-[#E8E3DA] overflow-hidden flex">
                    <div
                      style={{ width: `${drop.fillPct}%` }}
                      className="h-full bg-[#163020] transition-all duration-300"
                    />
                    {previewAddPct > 0 && !drop.isClosed && (
                      <div
                        style={{ width: `${previewAddPct}%` }}
                        className="h-full bg-[#D96B27]/80 transition-all duration-300"
                      />
                    )}
                  </div>
                </div>

                <div className="text-xs font-bold flex items-center gap-1.5">
                  <Truck
                    className={`w-4 h-4 shrink-0 ${
                      unlockedWithOrder ? 'text-emerald-700' : 'text-[#526056]'
                    }`}
                  />
                  {drop.freeDeliveryUnlocked ? (
                    <span className="text-emerald-800">
                      Community goal reached ({drop.freeThresholdKg} kg) — FREE
                      delivery unlocked for everyone!
                    </span>
                  ) : unlockedWithOrder ? (
                    <span className="text-emerald-800">
                      Your order unlocks FREE delivery (₹0) for this Harvest
                      Drop!
                    </span>
                  ) : (
                    <span className="text-[#526056]">
                      {formatNum(kgStillNeededAfter)} kg more in this community
                      batch unlocks FREE delivery (goal: {drop.freeThresholdKg}{' '}
                      kg).
                    </span>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 mt-4 text-xs">
              <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E8E3DA]">
                <div className="text-[#526056] flex items-center gap-1">
                  <Leaf className="w-3.5 h-3.5 text-[#163020]" /> Method
                </div>
                <div className="font-bold text-[#163020] mt-0.5">
                  {crop.farming_method || 'Natural'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E8E3DA]">
                <div className="text-[#526056] flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#163020]" /> Batch /
                  Harvest
                </div>
                <div className="font-bold text-[#163020] mt-0.5 truncate">
                  {crop.next_harvest_date || crop.harvest_date || 'Fresh Daily'}
                </div>
              </div>
            </div>

            {/* Farm Card + Live Follow Farm Button */}
            <div className="mt-4 p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E8E3DA] flex flex-wrap items-center justify-between gap-2.5">
              <Link to={farmUrl} className="min-w-0 flex-1 group">
                <div className="text-xs text-[#D96B27] font-bold flex items-center gap-1.5 flex-wrap">
                  <Store className="w-3.5 h-3.5" />
                  Direct From Verified Farm
                  {crop.farm_code && (
                    <span className="px-2 py-0.5 rounded-full bg-[#EFECE6] text-[#163020] text-[10px] font-extrabold">
                      {crop.farm_code}
                    </span>
                  )}
                </div>
                <div className="font-extrabold text-[#163020] text-sm mt-0.5 group-hover:underline truncate">
                  {crop.farmer_name} — {crop.village}, {crop.taluka}
                </div>
                <div className="text-[10px] font-bold text-[#526056] mt-0.5">
                  Batch: {batchCode}
                </div>
              </Link>

              <FollowFarmButton
                farmerId={crop.farmer_id}
                farmCode={crop.farm_code}
                compact
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#E8E3DA] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-[#163020]">
                  ₹{formatNum(shownUnitRate)}
                </span>
                <span className="text-sm text-[#526056]">
                  /{getUnitShortLabel(unit, lang)}
                </span>
                {shownRetailRate > shownUnitRate && (
                  <span className="text-sm text-slate-400 line-through">
                    ₹{formatNum(shownRetailRate)}
                  </span>
                )}
              </div>

              {qualifiesBulk && (
                <span className="px-2.5 py-1 rounded-full bg-blue-100 text-[#1E3A5F] text-[11px] font-extrabold">
                  Wholesale -12% Applied
                </span>
              )}
            </div>

            <div className="text-xs font-semibold text-[#526056] flex flex-wrap items-center justify-between gap-2">
              <span>
                ₹{tiers.kg}/kg • ₹{tiers.man}/Man • ₹{tiers.quintal}/Qtl
              </span>
              <span>
                {t.stock}:{' '}
                <strong className="text-[#163020]">
                  {formatWeightSmart(maxQtyKg, lang)}
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-1 bg-[#EFECE6] p-1 rounded-xl border border-[#E8E3DA]">
              {UNIT_LIST.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => handleUnitChange(u.id)}
                  className={`flex-1 min-h-9 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                    unit === u.id
                      ? 'bg-[#163020] text-white'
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

            <div className="flex items-center gap-3">
              <div className="relative w-28">
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  value={qtyInput}
                  onChange={(e) => setQtyInput(e.target.value)}
                  className="w-full min-h-12 px-3 border border-[#D8D2C5] rounded-xl text-sm font-bold text-center bg-white"
                />
              </div>
              <button
                type="button"
                disabled={maxQtyKg <= 0 || drop.isClosed}
                onClick={handleAdd}
                className="flex-1 min-h-12 px-4 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white font-bold text-sm shadow-xs cursor-pointer disabled:bg-slate-300"
              >
                {drop.isClosed
                  ? 'Drop Closed — Harvesting'
                  : drop.isDrop
                  ? `Pre-Book ${formatNum(qtyInput || 0)} ${getUnitShortLabel(unit, lang)} — ₹${lineTotal}`
                  : `Add ${formatNum(qtyInput || 0)} ${getUnitShortLabel(unit, lang)} — ₹${lineTotal}`}
              </button>
            </div>

            {qtyKg > 0 && (
              <div className="text-[11px] text-[#526056] font-semibold">
                Selected weight:{' '}
                <strong className="text-[#163020]">
                  {formatWeightSmart(qtyKg, lang)}
                </strong>
                {minQtyKg > 1 &&
                  ` • Min order: ${formatWeightSmart(minQtyKg, lang)}`}
              </div>
            )}
          </div>
        </div>
      </div>

      <FairShareBar
        farmerName={crop.farmer_name}
        unitPricePerKg={effectivePriceKg}
        retailPricePerKg={retailPriceKg}
        qtyKg={qtyKg > 0 ? qtyKg : minQtyKg}
        lang={lang}
        dropFreeDelivery={unlockedWithOrder}
      />

      <div className="bg-white rounded-3xl border border-[#E8E3DA] p-6">
        <h2 className="font-editorial text-lg font-extrabold text-[#163020] flex items-center gap-2">
          <Star className="w-5 h-5 text-[#D96B27] fill-[#D96B27]" />
          Verified Buyer Reviews ({cropReviews.length})
        </h2>
        {cropReviews.length === 0 ? (
          <p className="text-sm text-[#526056] mt-2">
            No reviews yet. Only buyers with a delivered order can review this
            harvest.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {cropReviews.map((r) => (
              <div
                key={r.id}
                className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E8E3DA] text-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#163020]">
                    {r.consumer_name}
                  </span>
                  <span className="text-[#D96B27] font-bold">
                    {'★'.repeat(r.rating)}
                  </span>
                </div>
                <p className="text-[#526056] text-xs mt-1">{r.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ---------------- PROFESSIONAL FARM STOREFRONT + FOLLOW FARM (/farm/:farmRef) ----------------
function FarmStorefrontPage() {
  const { farmRef } = useParams()
  const decodedRef = decodeURIComponent(farmRef || '').trim()
  const { crops, farms, reviews, userLoc } = useApp()

  const farmProfile = useMemo(() => {
    const q = decodedRef.toLowerCase()
    return farms.find(
      (f) =>
        (f.farm_code || '').toLowerCase() === q ||
        (f.farm_name || '').toLowerCase() === q
    )
  }, [farms, decodedRef])

  const farmCrops = useMemo(() => {
    const q = decodedRef.toLowerCase()
    return crops
      .filter((c) => {
        if (c.approval_status !== 'Approved') return false
        if (farmProfile) {
          return (
            c.farmer_id === farmProfile.id ||
            (c.farm_code &&
              farmProfile.farm_code &&
              c.farm_code.toLowerCase() === farmProfile.farm_code.toLowerCase()) ||
            (c.farmer_name || '').toLowerCase() ===
              (farmProfile.farm_name || '').toLowerCase()
          )
        }
        return (
          (c.farm_code || '').toLowerCase() === q ||
          (c.farmer_name || '').toLowerCase() === q
        )
      })
      .map((c) => ({
        ...c,
        distanceKm: getDistanceKm(
          userLoc.lat,
          userLoc.lon,
          c.latitude,
          c.longitude
        ),
      }))
  }, [crops, farmProfile, decodedRef, userLoc])

  const firstCrop = farmCrops[0]
  const farmOwnerId = farmProfile?.id || firstCrop?.farmer_id || null
  const displayName =
    farmProfile?.farm_name || firstCrop?.farmer_name || decodedRef
  const farmCode = farmProfile?.farm_code || firstCrop?.farm_code || null
  const phone = farmProfile?.phone || firstCrop?.farmer_phone || ''
  const locationText = [
    farmProfile?.farm_village || firstCrop?.village,
    farmProfile?.farm_taluka || firstCrop?.taluka,
    farmProfile?.farm_district || firstCrop?.district,
    farmProfile?.farm_state,
  ]
    .filter(Boolean)
    .join(', ')

  const farmCropIds = new Set(farmCrops.map((c) => c.id))
  const farmReviews = reviews.filter((r) => farmCropIds.has(r.crop_id))
  const avgRating =
    farmReviews.length > 0
      ? (
          farmReviews.reduce((s, r) => s + Number(r.rating), 0) /
          farmReviews.length
        ).toFixed(1)
      : null

  return (
    <div className="space-y-6 pb-20 md:pb-6">
      <div className="bg-[#163020] text-[#FAF8F5] rounded-3xl p-6 sm:p-8 flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wide text-[#D96B27]">
              Verified Agro Setu Farm
            </span>
            {farmCode && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-xs font-extrabold text-[#FAF8F5]">
                <BadgeCheck className="w-3.5 h-3.5 text-[#D96B27]" />
                Farm ID: {farmCode}
              </span>
            )}
            {avgRating && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 text-xs font-bold text-[#FAF8F5]">
                <Star className="w-3 h-3 text-[#D96B27] fill-[#D96B27]" />
                {avgRating} ({farmReviews.length})
              </span>
            )}
          </div>

          <h1 className="font-editorial text-2xl sm:text-4xl font-extrabold">
            {displayName}
          </h1>

          {locationText && (
            <p className="text-sm text-[#D8E2DC] flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#D96B27] shrink-0" />
              {locationText}
            </p>
          )}

          {farmProfile?.farm_bio && (
            <p className="text-xs sm:text-sm text-[#D8E2DC]/90 leading-relaxed pt-1">
              {farmProfile.farm_bio}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <FollowFarmButton
            farmerId={farmOwnerId}
            farmCode={farmCode}
            darkSurface
          />
          {phone && (
            <a
              href={`https://wa.me/91${cleanPhone(phone)}?text=${encodeURIComponent(
                `Namaste ${displayName}! I found your verified farm (${farmCode || 'Agro Setu'}) and would like to inquire about fresh produce.`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="min-h-10 px-4 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white font-bold text-xs flex items-center gap-1.5"
            >
              <MessageCircle className="w-4 h-4 text-[#D96B27]" />
              WhatsApp Farm
            </a>
          )}
          <a
            href={`https://wa.me/?text=${encodeURIComponent(
              `Buy fresh farm harvests directly from ${displayName}${farmCode ? ` (${farmCode})` : ''} on Agro Setu: ${window.location.href}`
            )}`}
            target="_blank"
            rel="noreferrer"
            className="min-h-10 px-4 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white font-bold text-xs flex items-center gap-1.5"
          >
            <Share2 className="w-4 h-4" /> Share Farm
          </a>
        </div>
      </div>

      {farmCrops.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E8E3DA] p-10 text-center text-[#526056]">
          No active harvests listed by this farm right now.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {farmCrops.map((crop) => (
            <CropCard key={crop.id} crop={crop} />
          ))}
        </div>
      )}
    </div>
  )
}

// ---------------- ADMIN MODERATION CONSOLE ----------------
function AdminPage() {
  const {
    isAdmin,
    crops,
    orders,
    qualityLogs,
    sessionUser,
    setShowAuthModal,
    lang,
    t,
    fetchAllData,
    notify,
  } = useApp()

  const [activeTab, setActiveTab] = useState('Pending')
  const [adminSearch, setAdminSearch] = useState('')
  const [busyCropId, setBusyCropId] = useState(null)

  if (!isAdmin) {
    return (
      <div className="bg-white rounded-3xl border border-[#E8E3DA] p-10 max-w-lg mx-auto text-center space-y-3 shadow-xs">
        <Lock className="w-10 h-10 text-[#163020] mx-auto" />
        <h2 className="font-editorial text-xl font-extrabold text-[#163020]">
          Admin Access Restricted
        </h2>
        <p className="text-sm text-[#526056]">
          This verification console is locked to Agro Setu administrators only.
        </p>
        {!sessionUser && (
          <button
            type="button"
            onClick={() => setShowAuthModal(true)}
            className="min-h-11 px-5 rounded-xl bg-[#163020] hover:bg-emerald-950 text-white font-bold text-sm cursor-pointer"
          >
            Login as Admin
          </button>
        )}
      </div>
    )
  }

  const handleDecision = async (crop, nextStatus) => {
    setBusyCropId(crop.id)
    const { error } = await supabase
      .from('crops')
      .update({ approval_status: nextStatus })
      .eq('id', crop.id)

    if (error) {
      setBusyCropId(null)
      notify(error.message, 'error')
      return
    }

    const actionLabel =
      nextStatus === 'Pending'
        ? 'Unapproved (Moved to Pending)'
        : nextStatus

    await supabase.from('quality_logs').insert([
      {
        crop_id: crop.id,
        verified_by: sessionUser?.email || 'Agro Setu Admin',
        freshness_rating: nextStatus === 'Approved' ? 5 : 2,
        verification_note: `${actionLabel}: ${crop.crop_name} from ${crop.farmer_name} (${crop.village})`,
      },
    ])

    await fetchAllData()
    setBusyCropId(null)
    notify(`${crop.crop_name} → ${actionLabel}`)
  }

  const pendingCrops = crops.filter((c) => c.approval_status === 'Pending')
  const approvedCrops = crops.filter((c) => c.approval_status === 'Approved')
  const rejectedCrops = crops.filter((c) => c.approval_status === 'Rejected')

  const tabMap = {
    Pending: pendingCrops,
    Approved: approvedCrops,
    Rejected: rejectedCrops,
  }

  const filteredQueue = (tabMap[activeTab] || []).filter((c) => {
    const q = adminSearch.trim().toLowerCase()
    if (!q) return true
    return (
      (c.crop_name || '').toLowerCase().includes(q) ||
      (c.crop_name_gu || '').toLowerCase().includes(q) ||
      (c.crop_name_hi || '').toLowerCase().includes(q) ||
      (c.category || '').toLowerCase().includes(q) ||
      (c.farmer_name || '').toLowerCase().includes(q) ||
      (c.farm_code || '').toLowerCase().includes(q) ||
      (c.village || '').toLowerCase().includes(q) ||
      (c.district || '').toLowerCase().includes(q)
    )
  })

  const activeOrders = orders.filter((o) => o.order_status !== 'Cancelled')
  const totalRevenue = activeOrders.reduce(
    (s, o) => s + Number(o.total_price || 0),
    0
  )

  return (
    <div className="space-y-6 pb-20 md:pb-6">
      <div className="bg-[#163020] text-[#FAF8F5] rounded-3xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#D96B27]">
            Quality &amp; Marketplace Moderation
          </span>
          <h1 className="font-editorial text-2xl sm:text-4xl font-extrabold mt-1 flex items-center gap-2">
            <ShieldCheck className="w-7 h-7 text-[#D96B27]" />
            {t.adminTitle}
          </h1>
        </div>
        <div className="text-xs text-[#D8E2DC]">
          Approved crops activate their Digital Harvest Passport, Crate QR &amp;
          Live Harvest Drop status automatically
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t.pendingApprovals, value: pendingCrops.length },
          { label: 'Live Approved', value: approvedCrops.length },
          { label: 'Active Orders', value: activeOrders.length },
          { label: t.totalRevenue, value: `₹${totalRevenue}` },
        ].map((k, idx) => (
          <div
            key={idx}
            className="bg-white rounded-2xl border border-[#E8E3DA] p-5"
          >
            <div className="text-xs text-[#526056] font-semibold">
              {k.label}
            </div>
            <div className="text-2xl font-extrabold text-[#163020] mt-1">
              {k.value}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-3xl border border-[#E8E3DA] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'Pending', label: `Pending Review (${pendingCrops.length})` },
              {
                id: 'Approved',
                label: `Approved / Live (${approvedCrops.length})`,
              },
              { id: 'Rejected', label: `Rejected (${rejectedCrops.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-10 px-4 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#163020] text-white'
                    : 'bg-[#EFECE6] text-[#526056] hover:text-[#163020]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[#526056] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={adminSearch}
              onChange={(e) => setAdminSearch(e.target.value)}
              placeholder="Filter crop, category, farmer, Farm ID..."
              className="w-full min-h-10 pl-9 pr-3 rounded-xl bg-[#FAF8F5] border border-[#E8E3DA] text-xs text-[#163020] outline-none focus:border-[#163020]"
            />
          </div>
        </div>

        {filteredQueue.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA] text-center text-sm text-[#526056]">
            {activeTab === 'Pending'
              ? 'All caught up! No pending crops waiting for review.'
              : `No ${activeTab.toLowerCase()} crops match your search.`}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredQueue.map((c) => {
              const busy = busyCropId === c.id
              const tiers = getPriceTiers(c.price_per_kg)
              const emoji = CATEGORY_STYLE[c.category]?.emoji || '🌱'
              return (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {c.image_url ? (
                      <img
                        src={c.image_url}
                        alt={c.crop_name}
                        className="w-12 h-12 rounded-xl object-cover border border-[#E8E3DA] shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-[#EFECE6] flex items-center justify-center text-xl shrink-0">
                        {emoji}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-bold text-[#163020] text-sm flex flex-wrap items-center gap-1.5">
                        <span>{getLocalizedCropName(c, lang)}</span>
                        {c.listing_type === 'harvest_drop' && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] px-2 py-0.5 rounded-full bg-[#D96B27]/15 text-[#D96B27] font-extrabold">
                            <Flame className="w-3 h-3" />
                            Drop
                          </span>
                        )}
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-white border border-[#E8E3DA] text-[#526056] font-extrabold">
                          {t[c.category] || c.category}
                        </span>
                        {c.farm_code && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#EFECE6] text-[#163020] font-extrabold">
                            {c.farm_code}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#526056]">
                        {c.farmer_name} • {c.village}, {c.taluka} •{' '}
                        <strong className="text-[#163020]">
                          ₹{tiers.kg}/kg (₹{tiers.man}/Man)
                        </strong>{' '}
                        • Stock: {formatWeightSmart(c.stock_kg, lang)}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {activeTab === 'Pending' && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDecision(c, 'Approved')}
                          className="min-h-9 px-3.5 rounded-xl bg-[#163020] hover:bg-emerald-950 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          {busy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Check className="w-3.5 h-3.5" />
                          )}
                          {busy ? 'Saving...' : t.approve}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDecision(c, 'Rejected')}
                          className="min-h-9 px-3.5 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          {t.reject}
                        </button>
                      </>
                    )}

                    {activeTab === 'Approved' && (
                      <>
                        <Link
                          to={`/passport/${c.id}`}
                          className="min-h-9 px-3 rounded-xl bg-[#163020] hover:bg-emerald-950 text-[#FAF8F5] text-xs font-bold inline-flex items-center gap-1.5"
                        >
                          <QrCode className="w-3.5 h-3.5 text-[#D96B27]" />
                          Passport
                        </Link>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDecision(c, 'Pending')}
                          className="min-h-9 px-3.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          {busy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <RotateCcw className="w-3.5 h-3.5" />
                          )}
                          Unapprove
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDecision(c, 'Rejected')}
                          className="min-h-9 px-3.5 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          Remove / Reject
                        </button>
                      </>
                    )}

                    {activeTab === 'Rejected' && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDecision(c, 'Approved')}
                          className="min-h-9 px-3.5 rounded-xl bg-[#163020] hover:bg-emerald-950 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          {busy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Check className="w-3.5 h-3.5" />
                          )}
                          Approve Live
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDecision(c, 'Pending')}
                          className="min-h-9 px-3.5 rounded-xl bg-[#EFECE6] hover:bg-[#E8E3DA] text-[#163020] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Move to Pending
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div className="bg-white rounded-3xl border border-[#E8E3DA] p-5 sm:p-6">
        <h2 className="font-bold text-[#163020] mb-3">
          {t.qualityLogsTitle} ({qualityLogs.length})
        </h2>
        <div className="space-y-2 max-h-72 overflow-y-auto">
          {qualityLogs.map((log) => (
            <div
              key={log.id}
              className="text-xs p-3 rounded-xl bg-[#FAF8F5] border border-[#E8E3DA] text-[#163020]"
            >
              {log.verification_note} — <strong>{log.verified_by}</strong>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ---------------- APP SHELL (GLOBAL REALTIME WEBSOCKET SYNC) ----------------
function AppShell() {
  const { toast, fetchAllData } = useApp()

  // Broadcast live DB updates (crops, orders, bulk_offers) across every open screen
  useRealtimeSync(fetchAllData)

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#163020] flex flex-col">
      {toast && (
        <div
          className={`fixed bottom-20 md:bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg text-white text-sm font-medium flex items-center gap-2 ${
            toast.type === 'error' ? 'bg-rose-600' : 'bg-[#163020]'
          }`}
        >
          {toast.type === 'error' ? (
            <XCircle className="w-4 h-4" />
          ) : (
            <CheckCircle className="w-4 h-4" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <Navbar />
      <AuthModal />
      <OnboardingModal />
      <CartDrawer />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/market" element={<MarketPage />} />
          <Route path="/bulk" element={<BulkTradePage />} />
          <Route path="/crop/:id" element={<CropDetailPage />} />
          <Route path="/passport/:id" element={<PassportPage />} />
          <Route path="/farm/:farmRef" element={<FarmStorefrontPage />} />
          <Route path="/farmer" element={<FarmerDashboard />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/admin" element={<AdminPage />} />
        </Routes>
      </main>

      <footer className="hidden md:block bg-white border-t border-[#E8E3DA] py-5 mt-10">
        <div className="max-w-6xl mx-auto px-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#526056]">
          <div>
            <strong className="text-[#163020]">Agro Setu</strong> — Direct
            Farm-to-Home &amp; Bulk Trade Marketplace
          </div>
          <div>
            Developed by Rajveersinh Parmar • BCA (Hons.) Semester 6 • AMPICS,
            Ganpat University
          </div>
        </div>
      </footer>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </BrowserRouter>
  )
}