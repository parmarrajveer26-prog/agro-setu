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
      {/* Adaptive Top Bar (Compact on Mobile, Full Pill Nav on Desktop) */}
      <header className="sticky top-0 z-40 bg-[#FAF8F5]/95 backdrop-blur border-b border-[#E8E3DA]">
        <div className="max-w-6xl mx-auto px-2.5 sm:px-4 h-14 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-3">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2 min-w-0 shrink">
            <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#163020] text-[#FAF8F5] flex items-center justify-center shadow-xs shrink-0">
              <Sprout className="w-4 h-4 sm:w-5 sm:h-5 text-[#D96B27]" />
            </span>
            <div className="leading-tight min-w-0">
              <div className="font-editorial text-[15px] sm:text-lg font-extrabold text-[#163020] truncate">
                {t.brand || 'Agro Setu'}
              </div>
              <div className="hidden lg:block text-[10px] font-bold text-[#526056]">
                {t.tagline}
              </div>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1 bg-[#EFECE6] border border-[#E8E3DA] p-1 rounded-2xl shrink-0">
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

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Mobile Admin Pill */}
            {isAdmin && (
              <Link
                to="/admin"
                className={`md:hidden h-9 px-2 rounded-xl text-[11px] font-extrabold inline-flex items-center gap-1 transition shrink-0 ${
                  isActive('/admin')
                    ? 'bg-[#D96B27] text-white'
                    : 'bg-[#163020] text-[#FAF8F5]'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#D96B27] shrink-0" />
                <span>{t.navAdmin || 'Admin'}</span>
              </Link>
            )}

            {/* Compact Mobile Language Dropdown (Saves ~60px on small phones) */}
            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              className="md:hidden h-9 px-1.5 rounded-xl bg-[#EFECE6] border border-[#E8E3DA] text-[12px] font-extrabold text-[#163020] outline-none cursor-pointer"
            >
              {LANG_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>

            {/* Desktop 3-Button Language Switcher */}
            <div className="hidden md:flex items-center bg-[#EFECE6] border border-[#E8E3DA] rounded-xl p-0.5">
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

            {/* Farm Basket Button (Floating badge keeps width compact on mobile) */}
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative h-9 w-9 sm:w-auto sm:px-3 rounded-xl bg-white border border-[#E8E3DA] hover:border-[#163020] text-[#163020] inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              aria-label="Open Farm Basket"
            >
              <ShoppingBag className="w-4 h-4 text-[#D96B27]" />
              <span className="hidden lg:inline text-xs font-bold">Basket</span>
              {cart.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 sm:static min-w-4.5 h-4.5 px-1 rounded-full bg-[#D96B27] text-white text-[10px] font-extrabold flex items-center justify-center">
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
                aria-label={t.logout || 'Logout'}
                className="h-9 w-9 sm:w-auto sm:px-3 rounded-xl bg-[#EFECE6] hover:bg-[#E8E3DA] text-[#163020] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4 text-[#526056]" />
                <span className="hidden sm:inline">{t.logout || 'Logout'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="h-9 px-2.5 sm:px-3 rounded-xl bg-[#163020] hover:bg-emerald-950 text-[#FAF8F5] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <LogIn className="w-3.5 h-3.5 text-[#D96B27]" />
                <span className="hidden xs:inline sm:inline">
                  {t.login || 'Sign In'}
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Dock */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FAF8F5]/95 backdrop-blur border-t border-[#E8E3DA] px-1.5 pt-1.5 pb-safe shadow-[0_-4px_16px_rgba(22,48,32,0.08)]">
        <div className="grid grid-cols-5 gap-1 max-w-lg mx-auto">
          {navLinks.map((item) => {
            const Icon = item.icon
            const active = isActive(item.to)
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`py-1.5 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition active:scale-95 ${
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