import { Link, useLocation } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import {
  Sprout,
  Home,
  MapPin,
  Building2,
  Tractor,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  LogIn,
  LogOut,
} from 'lucide-react'

const LANG_OPTIONS = [
  { code: 'en', label: 'EN' },
  { code: 'gu', label: 'ગુજ' },
  { code: 'hi', label: 'हिं' },
]

export default function Navbar() {
  const {
    lang,
    setLang,
    t,
    sessionUser,
    profile,
    isAdmin,
    setShowAuthModal,
    logout,
    cart,
    setCartOpen,
  } = useApp()

  const { pathname } = useLocation()

  const isActive = (path) =>
    path === '/' ? pathname === '/' : pathname.startsWith(path)

  const navLinks = [
    { to: '/', label: t.navHome || 'Home', icon: Home },
    { to: '/market', label: t.navMarket || 'Farms', icon: MapPin },
    { to: '/bulk', label: t.navBulk || 'Bulk', icon: Building2 },
    { to: '/farmer', label: t.navFarmer || 'Farmer', icon: Tractor },
    { to: '/orders', label: t.navOrders || 'Orders', icon: PackageCheck },
  ]

  return (
    <>
      {/* Unified Earth & Paper Top Bar (Laptop & Mobile) */}
      <header className="sticky top-0 z-40 bg-[#FAF8F5]/95 backdrop-blur border-b border-[#E8E3DA]">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 h-16 flex items-center justify-between gap-2">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <span className="w-9 h-9 rounded-xl bg-[#163020] text-[#FAF8F5] flex items-center justify-center shadow-xs">
              <Sprout className="w-5 h-5 text-[#D96B27]" />
            </span>
            <div className="leading-tight">
              <div className="font-editorial text-lg font-extrabold text-[#163020]">
                {t.brand || 'Agro Setu'}
              </div>
              <div className="hidden lg:block text-[10px] font-bold text-[#526056]">
                {t.tagline}
              </div>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1 bg-[#EFECE6] border border-[#E8E3DA] p-1 rounded-2xl">
            {navLinks.map((item) => {
              const Icon = item.icon
              const active = isActive(item.to)
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`px-3 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition ${
                    active
                      ? 'bg-[#163020] text-[#FAF8F5] shadow-xs'
                      : 'text-[#526056] hover:text-[#163020]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </Link>
              )
            })}

            {isAdmin && (
              <Link
                to="/admin"
                className={`px-3 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition ${
                  isActive('/admin')
                    ? 'bg-[#D96B27] text-white shadow-xs'
                    : 'text-[#D96B27] hover:bg-white/70'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                {t.navAdmin || 'Admin'}
              </Link>
            )}
          </nav>

          {/* Right Controls (Consistent Across Laptop & Mobile) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Mobile Admin Shortcut Pill (Always visible on mobile for Admin accounts) */}
            {isAdmin && (
              <Link
                to="/admin"
                className={`md:hidden min-h-9 px-2.5 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1 transition ${
                  isActive('/admin')
                    ? 'bg-[#D96B27] text-white'
                    : 'bg-[#163020] text-[#FAF8F5]'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#D96B27] shrink-0" />
                <span>{t.navAdmin || 'Admin'}</span>
              </Link>
            )}

            {/* Compact Language Switcher */}
            <div className="flex items-center bg-[#EFECE6] border border-[#E8E3DA] rounded-xl p-0.5">
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setLang(opt.code)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                    lang === opt.code
                      ? 'bg-[#163020] text-[#FAF8F5]'
                      : 'text-[#526056] hover:text-[#163020]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Farm Basket Button */}
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative min-h-9 px-2.5 sm:px-3 rounded-xl bg-white border border-[#E8E3DA] hover:border-[#163020] text-[#163020] inline-flex items-center gap-1.5 cursor-pointer"
              aria-label="Open Farm Basket"
            >
              <ShoppingBag className="w-4 h-4 text-[#D96B27]" />
              <span className="hidden lg:inline text-xs font-bold">Basket</span>
              {cart.length > 0 && (
                <span className="min-w-5 h-5 px-1 rounded-full bg-[#D96B27] text-white text-[10px] font-extrabold flex items-center justify-center">
                  {cart.length}
                </span>
              )}
            </button>

            {/* Sign In / Logout */}
            {sessionUser ? (
              <button
                type="button"
                onClick={logout}
                title={`${profile?.full_name || sessionUser.email} — ${t.logout}`}
                className="min-h-9 px-2.5 sm:px-3 rounded-xl bg-[#EFECE6] hover:bg-[#E8E3DA] text-[#163020] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 text-[#526056]" />
                <span className="hidden sm:inline">{t.logout || 'Logout'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="min-h-9 px-3 rounded-xl bg-[#163020] hover:bg-emerald-950 text-[#FAF8F5] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 text-[#D96B27]" />
                <span>{t.login || 'Sign In'}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Unified Earth & Paper Mobile Bottom Dock */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FAF8F5]/95 backdrop-blur border-t border-[#E8E3DA] px-2 pt-1.5 pb-safe shadow-[0_-4px_16px_rgba(22,48,32,0.06)]">
        <div className="grid grid-cols-5 gap-1">
          {navLinks.map((item) => {
            const Icon = item.icon
            const active = isActive(item.to)
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`py-1.5 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition ${
                  active
                    ? 'bg-[#163020] text-[#FAF8F5]'
                    : 'text-[#526056] hover:text-[#163020]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${
                    active ? 'text-[#D96B27]' : 'text-current'
                  }`}
                />
                <span className="text-[10px] font-extrabold leading-tight truncate max-w-full">
                  {item.label}
                </span>
              </Link>
            )
          })}
        </div>
      </nav>
    </>
  )
}