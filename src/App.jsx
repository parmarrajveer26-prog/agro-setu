import { useMemo, useState } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useParams,
  useNavigate,
} from 'react-router-dom'
import { AppProvider, useApp } from './context/AppContext'
import Navbar from './components/Navbar'
import AuthModal from './components/AuthModal'
import OnboardingModal from './components/OnboardingModal'
import CartDrawer from './components/CartDrawer'
import CropCard from './components/CropCard'
import MarketPage from './pages/MarketPage'
import FarmerDashboard from './pages/FarmerDashboard'
import OrdersPage from './pages/OrdersPage'
import { getDistanceKm, getLocalizedCropName } from './translations'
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
} from 'lucide-react'

// ---------------- HOME PAGE ----------------
function HomePage() {
  const { t, crops, userLoc, dataLoading } = useApp()

  const featuredCrops = useMemo(() => {
    return crops
      .filter((c) => c.approval_status === 'Approved')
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

  return (
    <div className="space-y-10">
      <section className="bg-gradient-to-br from-emerald-700 via-emerald-800 to-green-900 text-white rounded-3xl p-7 sm:p-12 shadow-lg">
        <span className="inline-flex items-center gap-1.5 bg-white/15 border border-white/25 text-emerald-100 text-xs font-semibold px-3 py-1 rounded-full">
          <Sprout className="w-3.5 h-3.5" />
          {t.heroBadge} • Harvest-on-Demand
        </span>
        <h1 className="text-3xl sm:text-5xl font-extrabold mt-4 max-w-3xl leading-tight">
          {t.heroTitle}
        </h1>
        <p className="text-emerald-100 mt-4 max-w-2xl text-base sm:text-lg">
          {t.heroSub}
        </p>

        <div className="mt-7 flex flex-wrap gap-3">
          <Link
            to="/market"
            className="px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm sm:text-base flex items-center gap-2 shadow"
          >
            <MapPin className="w-5 h-5" />
            {t.btnExplore}
          </Link>
          <Link
            to="/farmer"
            className="px-6 py-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-semibold text-sm sm:text-base flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            {t.btnSell}
          </Link>
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-extrabold text-slate-900 mb-5">
          {t.howItWorks}
        </h2>
        <div className="grid sm:grid-cols-3 gap-5">
          {[
            { icon: Navigation, title: t.step1Title, desc: t.step1Desc },
            { icon: ShoppingBag, title: t.step2Title, desc: t.step2Desc },
            { icon: Truck, title: t.step3Title, desc: t.step3Desc },
          ].map((s, idx) => (
            <div
              key={idx}
              className="bg-white p-6 rounded-2xl border border-emerald-100 shadow-xs"
            >
              <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
                <s.icon className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-slate-900">{s.title}</h3>
              <p className="text-sm text-slate-600 mt-2">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-2xl font-extrabold text-slate-900">
            {t.featuredTitle}
          </h2>
          <Link
            to="/market"
            className="text-sm font-bold text-emerald-700 hover:underline"
          >
            {t.viewAll} →
          </Link>
        </div>
        {dataLoading ? (
          <div className="text-center py-12 text-slate-500">
            Loading fresh farm harvests...
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredCrops.map((crop) => (
              <CropCard key={crop.id} crop={crop} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

// ---------------- SHAREABLE CROP DETAIL PAGE (/crop/:id) ----------------
function CropDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { crops, reviews, lang, t, userLoc, addToCart } = useApp()
  const crop = crops.find((c) => c.id === id)
  const [qty, setQty] = useState(Number(crop?.min_order_kg || 2))

  if (!crop) {
    return (
      <div className="bg-white rounded-2xl p-10 text-center border border-slate-200">
        <p className="text-slate-600">Crop listing not found.</p>
        <Link
          to="/market"
          className="text-emerald-700 font-bold text-sm mt-3 inline-block"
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

  return (
    <div className="space-y-6">
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:underline cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="bg-white rounded-3xl border border-emerald-100 shadow-xs overflow-hidden grid md:grid-cols-2">
        <div className="bg-gradient-to-br from-emerald-100 to-amber-100 min-h-72 flex items-center justify-center relative">
          {crop.image_url ? (
            <img
              src={crop.image_url}
              alt={crop.crop_name}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-8xl">🌱</span>
          )}
          {dist != null && (
            <span className="absolute top-4 left-4 bg-emerald-800 text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" /> {dist} {t.kmAway}
            </span>
          )}
        </div>

        <div className="p-6 sm:p-8 flex flex-col justify-between space-y-5">
          <div>
            <div className="flex items-start justify-between gap-2">
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold">
                {t[crop.category] || crop.category} • {crop.quality_grade}
              </span>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `Check out ${crop.crop_name} directly from ${crop.farmer_name} (₹${crop.price_per_kg}/kg): ${shareUrl}`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1 rounded-lg bg-green-50 text-green-700 text-xs font-bold flex items-center gap-1"
              >
                <Share2 className="w-3.5 h-3.5" /> Share
              </a>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-3">
              {getLocalizedCropName(crop, lang)}
            </h1>
            <p className="text-sm text-slate-600 mt-2">{crop.description}</p>

            <div className="grid grid-cols-2 gap-2.5 mt-5 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-slate-400 flex items-center gap-1">
                  <Leaf className="w-3.5 h-3.5 text-emerald-600" /> Method
                </div>
                <div className="font-bold text-slate-800 mt-0.5">
                  {crop.farming_method || 'Natural'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-slate-400 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-emerald-600" /> Next
                  Harvest
                </div>
                <div className="font-bold text-slate-800 mt-0.5">
                  {crop.next_harvest_date || crop.harvest_date || 'Fresh Daily'}
                </div>
              </div>
            </div>

            <Link
              to={`/farm/${encodeURIComponent(crop.farmer_name)}`}
              className="mt-4 p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between hover:bg-emerald-50"
            >
              <div>
                <div className="text-xs text-emerald-700 font-bold flex items-center gap-1">
                  <Store className="w-3.5 h-3.5" /> Direct From Verified Farm
                </div>
                <div className="font-extrabold text-slate-900 text-sm mt-0.5">
                  {crop.farmer_name} — {crop.village}, {crop.taluka}
                </div>
              </div>
              <span className="text-xs font-bold text-emerald-700">
                Visit Farm →
              </span>
            </Link>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-emerald-700">
                ₹{crop.price_per_kg}
              </span>
              <span className="text-sm text-slate-500">/kg</span>
              <span className="text-sm text-slate-400 line-through">
                ₹{crop.retail_price_per_kg}
              </span>
              <span className="ml-auto text-xs font-semibold text-slate-600">
                Stock: <strong>{crop.stock_kg} kg</strong>
              </span>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="number"
                min={crop.min_order_kg || 1}
                max={crop.stock_kg}
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
                className="w-24 px-3 py-2.5 border border-slate-300 rounded-xl text-sm font-bold text-center"
              />
              <button
                disabled={Number(crop.stock_kg) <= 0}
                onClick={() => addToCart(crop, qty)}
                className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow cursor-pointer disabled:bg-slate-300"
              >
                Add {qty} kg to Farm Basket — ₹{qty * Number(crop.price_per_kg)}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
          <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
          Verified Buyer Reviews ({cropReviews.length})
        </h2>
        {cropReviews.length === 0 ? (
          <p className="text-sm text-slate-500 mt-2">
            No reviews yet. Only buyers with a delivered order can review this
            harvest.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {cropReviews.map((r) => (
              <div
                key={r.id}
                className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">
                    {r.consumer_name}
                  </span>
                  <span className="text-amber-500 font-bold">
                    {'★'.repeat(r.rating)}
                  </span>
                </div>
                <p className="text-slate-600 text-xs mt-1">{r.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ---------------- SHAREABLE FARM STOREFRONT (/farm/:farmerName) ----------------
function FarmStorefrontPage() {
  const { farmerName } = useParams()
  const decodedName = decodeURIComponent(farmerName || '')
  const { crops, userLoc } = useApp()

  const farmCrops = crops
    .filter(
      (c) =>
        c.approval_status === 'Approved' &&
        c.farmer_name?.toLowerCase() === decodedName.toLowerCase()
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

  const first = farmCrops[0]

  return (
    <div className="space-y-6">
      <div className="bg-emerald-800 text-white rounded-3xl p-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase text-amber-300">
            Verified Agro Setu Farm Storefront
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            {decodedName}
          </h1>
          {first && (
            <p className="text-sm text-emerald-100 mt-1 flex items-center gap-1.5">
              <MapPin className="w-4 h-4" />
              {first.village}, {first.taluka}, {first.district}
            </p>
          )}
        </div>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(
            `Buy fresh farm harvests directly from ${decodedName} on Agro Setu: ${window.location.href}`
          )}`}
          target="_blank"
          rel="noreferrer"
          className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex items-center gap-1.5"
        >
          <Share2 className="w-4 h-4" /> Share Farm Link
        </a>
      </div>

      {farmCrops.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center text-slate-500">
          No active harvests listed by this farm right now.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {farmCrops.map((crop) => (
            <CropCard key={crop.id} crop={crop} />
          ))}
        </div>
      )}
    </div>
  )
}

// ---------------- ROLE-LOCKED ADMIN PAGE ----------------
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

  if (!isAdmin) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-10 max-w-lg mx-auto text-center space-y-3 shadow-xs">
        <Lock className="w-10 h-10 text-emerald-700 mx-auto" />
        <h2 className="text-xl font-extrabold text-slate-900">
          Admin Access Restricted
        </h2>
        <p className="text-sm text-slate-600">
          This verification console is locked to Agro Setu administrators only.
        </p>
        {!sessionUser && (
          <button
            onClick={() => setShowAuthModal(true)}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer"
          >
            Login as Admin
          </button>
        )}
      </div>
    )
  }

  const handleDecision = async (crop, status) => {
    const { error } = await supabase
      .from('crops')
      .update({ approval_status: status })
      .eq('id', crop.id)
    if (error) {
      notify(error.message, 'error')
      return
    }
    await supabase.from('quality_logs').insert([
      {
        crop_id: crop.id,
        verified_by: sessionUser?.email || 'Agro Setu Admin',
        freshness_rating: status === 'Approved' ? 5 : 2,
        verification_note: `${status}: ${crop.crop_name} from ${crop.farmer_name} (${crop.village})`,
      },
    ])
    notify(`Crop ${status} and audit logged!`)
    fetchAllData()
  }

  const totalRevenue = orders.reduce((s, o) => s + Number(o.total_price || 0), 0)
  const pendingCount = crops.filter((c) => c.approval_status === 'Pending').length

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
        <ShieldCheck className="w-7 h-7 text-emerald-700" />
        {t.adminTitle}
      </h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t.totalCrops, value: crops.length },
          { label: t.pendingApprovals, value: pendingCount },
          { label: t.totalOrders, value: orders.length },
          { label: t.totalRevenue, value: `₹${totalRevenue}` },
        ].map((k, idx) => (
          <div
            key={idx}
            className="bg-white rounded-2xl border border-slate-200 p-5"
          >
            <div className="text-xs text-slate-500 font-semibold">
              {k.label}
            </div>
            <div className="text-2xl font-extrabold text-emerald-800 mt-1">
              {k.value}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <h2 className="font-bold text-slate-900">Crop Verification Queue</h2>
        {crops.map((c) => (
          <div
            key={c.id}
            className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100"
          >
            <div className="flex items-center gap-3">
              {c.image_url ? (
                <img
                  src={c.image_url}
                  alt={c.crop_name}
                  className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center text-xl">
                  🌱
                </div>
              )}
              <div>
                <div className="font-bold text-slate-900 text-sm">
                  {getLocalizedCropName(c, lang)}{' '}
                  <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 ml-1">
                    {c.approval_status}
                  </span>
                </div>
                <div className="text-xs text-slate-600">
                  {c.farmer_name} • {c.village} • ₹{c.price_per_kg}/kg
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleDecision(c, 'Approved')}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
              >
                {t.approve}
              </button>
              <button
                onClick={() => handleDecision(c, 'Rejected')}
                className="px-3 py-1.5 rounded-lg bg-rose-100 text-rose-800 text-xs font-bold cursor-pointer"
              >
                {t.reject}
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <h2 className="font-bold text-slate-900 mb-3">
          {t.qualityLogsTitle} ({qualityLogs.length})
        </h2>
        <div className="space-y-2">
          {qualityLogs.map((log) => (
            <div
              key={log.id}
              className="text-xs p-3 rounded-xl bg-emerald-50 text-slate-800"
            >
              {log.verification_note} — <strong>{log.verified_by}</strong>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ---------------- APP SHELL ----------------
function AppShell() {
  const { toast } = useApp()

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg text-white text-sm font-medium flex items-center gap-2 ${
            toast.type === 'error' ? 'bg-rose-600' : 'bg-emerald-700'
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
          <Route path="/crop/:id" element={<CropDetailPage />} />
          <Route path="/farm/:farmerName" element={<FarmStorefrontPage />} />
          <Route path="/farmer" element={<FarmerDashboard />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/admin" element={<AdminPage />} />
        </Routes>
      </main>

      <footer className="bg-white border-t border-slate-200 py-5 mt-10">
        <div className="max-w-6xl mx-auto px-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div>
            <strong>Agro Setu</strong> — Direct Farm-to-Consumer Agricultural
            Marketplace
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