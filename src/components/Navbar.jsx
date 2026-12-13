import { Link, useLocation } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import {
  Sprout,
  Globe,
  ShoppingCart,
  LogIn,
  LogOut,
  ShieldCheck,
  User,
} from 'lucide-react'

export default function Navbar() {
  const {
    lang,
    setLang,
    t,
    sessionUser,
    profile,
    role,
    isAdmin,
    isFarmer,
    setShowAuthModal,
    logout,
    cart,
    setCartOpen,
    crops,
    orders,
  } = useApp()

  const location = useLocation()
  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0)
  const pendingCount = crops.filter((c) => c.approval_status === 'Pending').length

  const navItems = [
    { path: '/', label: t.navHome },
    { path: '/market', label: t.navMarket },
    ...(isFarmer ? [{ path: '/farmer', label: t.navFarmer }] : []),
    ...(sessionUser
      ? [{ path: '/orders', label: `${t.navOrders} (${orders.length})` }]
      : []),
    ...(isAdmin
      ? [
          {
            path: '/admin',
            label: pendingCount > 0 ? `${t.navAdmin} (${pendingCount})` : t.navAdmin,
          },
        ]
      : []),
  ]

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-emerald-100 shadow-xs">
      <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2.5 text-left">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
            <Sprout className="w-6 h-6" />
          </div>
          <div>
            <div className="text-lg font-extrabold text-emerald-800 leading-tight">
              {t.brand}
            </div>
            <div className="text-[11px] text-slate-500 hidden sm:block">
              {t.tagline}
            </div>
          </div>
        </Link>

        {/* Role-Aware Navigation */}
        <nav className="flex flex-wrap items-center gap-1 sm:gap-1.5">
          {navItems.map((item) => {
            const active = location.pathname === item.path
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition ${
                  active
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-700'
                }`}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>

        {/* Right Controls: Language + Cart + Auth */}
        <div className="flex items-center gap-2">
          {/* 3-Language Switcher */}
          <div className="flex items-center bg-emerald-50 border border-emerald-200 rounded-lg p-0.5 text-xs font-bold">
            <Globe className="w-3.5 h-3.5 text-emerald-700 ml-1.5 mr-1 hidden md:block" />
            {[
              { code: 'en', label: 'EN' },
              { code: 'gu', label: 'ગુજ' },
              { code: 'hi', label: 'हिन्दी' },
            ].map((l) => (
              <button
                key={l.code}
                onClick={() => setLang(l.code)}
                className={`px-2 py-1 rounded-md transition cursor-pointer ${
                  lang === l.code
                    ? 'bg-emerald-600 text-white'
                    : 'text-emerald-800 hover:bg-emerald-100'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>

          {/* Cart Button */}
          <button
            onClick={() => setCartOpen(true)}
            className="relative p-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 transition cursor-pointer"
            title="Farm Basket"
          >
            <ShoppingCart className="w-4 h-4" />
            {cart.length > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-emerald-700 text-white text-[10px] font-extrabold flex items-center justify-center">
                {cart.length}
              </span>
            )}
          </button>

          {/* Auth / Role Badge */}
          {sessionUser ? (
            <div className="flex items-center gap-1.5">
              <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold capitalize">
                {isAdmin ? (
                  <ShieldCheck className="w-3.5 h-3.5" />
                ) : (
                  <User className="w-3.5 h-3.5" />
                )}
                {profile?.full_name?.split(' ')[0] || 'User'} ({role})
              </span>
              <button
                onClick={logout}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
                title={sessionUser.email}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.logout}</span>
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowAuthModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              {t.login}
            </button>
          )}
        </div>
      </div>
    </header>
  )
}