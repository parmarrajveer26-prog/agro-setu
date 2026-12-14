import { Link, useLocation } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import {
  Sprout,
  ShoppingBag,
  MapPin,
  LogOut,
  User,
  Home,
  Compass,
  Package,
  ClipboardList,
  ShieldCheck,
} from 'lucide-react'

export default function Navbar() {
  const { pathname } = useLocation()
  const {
    lang,
    setLang,
    sessionUser,
    profile,
    isAdmin,
    isFarmer,
    setShowAuthModal,
    logout,
    cart,
    setCartOpen,
    userLoc,
  } = useApp()

  const cartCount = cart.reduce((sum, item) => sum + Number(item.qty || 0), 0)
  const isBulk = pathname.startsWith('/bulk')

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#FAF8F5]/95 backdrop-blur border-b border-[#E8E3DA]">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          {/* Brand + Location */}
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2">
              <span className="w-9 h-9 rounded-xl bg-[#163020] text-[#FAF8F5] flex items-center justify-center">
                <Sprout className="w-5 h-5" />
              </span>
              <div className="leading-tight">
                <div className="font-editorial font-extrabold text-lg text-[#163020]">
                  Agro Setu
                </div>
                <div className="hidden sm:flex items-center gap-1 text-[11px] text-[#526056]">
                  <MapPin className="w-3 h-3 text-[#D96B27]" />
                  {userLoc.label}
                </div>
              </div>
            </Link>

            {/* Desktop Mode Switch: Home Fresh vs Bulk Trade */}
            <div className="hidden md:flex items-center bg-[#EFECE6] p-1 rounded-xl border border-[#E8E3DA] ml-3">
              <Link
                to="/"
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                  !isBulk
                    ? 'bg-[#163020] text-white shadow-xs'
                    : 'text-[#526056] hover:text-[#163020]'
                }`}
              >
                Home Fresh
              </Link>
              <Link
                to="/bulk"
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                  isBulk
                    ? 'bg-[#1E3A5F] text-white shadow-xs'
                    : 'text-[#526056] hover:text-[#1E3A5F]'
                }`}
              >
                Bulk Trade
              </Link>
            </div>
          </div>

          {/* Desktop Links */}
          <nav className="hidden lg:flex items-center gap-5 text-sm font-semibold text-[#526056]">
            <Link
              to="/market"
              className={pathname === '/market' ? 'text-[#163020] font-bold' : 'hover:text-[#163020]'}
            >
              Near Farms
            </Link>
            <Link
              to="/orders"
              className={pathname === '/orders' ? 'text-[#163020] font-bold' : 'hover:text-[#163020]'}
            >
              Orders
            </Link>
            {isFarmer && (
              <Link
                to="/farmer"
                className={pathname === '/farmer' ? 'text-[#163020] font-bold' : 'hover:text-[#163020]'}
              >
                Farmer Studio
              </Link>
            )}
            {isAdmin && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1 text-[#D96B27] font-bold"
              >
                <ShieldCheck className="w-4 h-4" />
                Admin
              </Link>
            )}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {/* Language Switch */}
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              aria-label="Language"
              className="h-10 px-2.5 rounded-xl bg-white border border-[#E8E3DA] text-xs font-bold text-[#163020] cursor-pointer"
            >
              <option value="en">EN</option>
              <option value="gu">ગુજ</option>
              <option value="hi">हिं</option>
            </select>

            {/* Farm Basket Button */}
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative h-10 px-3 rounded-xl bg-white border border-[#E8E3DA] hover:border-[#163020] flex items-center gap-1.5 text-xs font-bold text-[#163020] cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-[#D96B27]" />
              <span className="hidden sm:inline">Basket</span>
              {cartCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#D96B27] text-white text-[10px] font-extrabold">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Auth Button */}
            {sessionUser ? (
              <div className="flex items-center gap-1.5">
                <span className="hidden sm:inline-flex items-center gap-1.5 h-10 px-3 rounded-xl bg-[#EFECE6] text-xs font-bold text-[#163020]">
                  <User className="w-3.5 h-3.5" />
                  {profile?.full_name?.split(' ')[0] || 'Account'}
                </span>
                <button
                  type="button"
                  onClick={logout}
                  title="Logout"
                  className="h-10 w-10 rounded-xl bg-white border border-[#E8E3DA] hover:bg-rose-50 hover:text-rose-700 flex items-center justify-center text-[#526056] cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="h-10 px-4 rounded-xl bg-[#163020] hover:bg-emerald-950 text-white text-xs font-bold cursor-pointer"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile 4-Tab Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FAF8F5]/95 backdrop-blur border-t border-[#E8E3DA] px-2 py-1.5 grid grid-cols-4 gap-1">
        <Link
          to="/"
          className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-bold ${
            pathname === '/' ? 'text-[#163020] bg-[#EFECE6]' : 'text-[#526056]'
          }`}
        >
          <Home className="w-5 h-5 mb-0.5" />
          Home
        </Link>
        <Link
          to="/market"
          className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-bold ${
            pathname === '/market' ? 'text-[#163020] bg-[#EFECE6]' : 'text-[#526056]'
          }`}
        >
          <Compass className="w-5 h-5 mb-0.5" />
          Map
        </Link>
        <Link
          to="/bulk"
          className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-bold ${
            pathname === '/bulk' ? 'text-[#1E3A5F] bg-blue-50' : 'text-[#526056]'
          }`}
        >
          <Package className="w-5 h-5 mb-0.5" />
          Bulk
        </Link>
        <Link
          to={isFarmer ? '/farmer' : '/orders'}
          className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-bold ${
            pathname === '/orders' || pathname === '/farmer'
              ? 'text-[#163020] bg-[#EFECE6]'
              : 'text-[#526056]'
          }`}
        >
          <ClipboardList className="w-5 h-5 mb-0.5" />
          {isFarmer ? 'Sell' : 'Orders'}
        </Link>
      </nav>
    </>
  )
}