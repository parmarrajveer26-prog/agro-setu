import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useApp } from '../context/AppContext'
import { getLocalizedCropName } from '../translations'
import { detectGpsLocation, cleanPhone, isValidPhone } from '../utils/geo'
import { getDropProgress } from '../utils/freshness'
import {
  calculateCartBreakdown,
  formatNum,
  formatWeightSmart,
  round2,
} from '../utils/units'
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  Truck,
  Store,
  CheckCircle,
  MessageCircle,
  LogIn,
  Navigation,
  Loader2,
  Flame,
  AlertTriangle,
} from 'lucide-react'

export default function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
    clearCart,
    lang,
    t,
    sessionUser,
    profile,
    userLoc,
    setUserLoc,
    setShowAuthModal,
    fetchAllData,
    notify,
  } = useApp()

  const navigate = useNavigate()
  const [fulfillmentType, setFulfillmentType] = useState('Scheduled Delivery')
  const [paymentMode, setPaymentMode] = useState('COD')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [locating, setLocating] = useState(false)
  const [formError, setFormError] = useState('')
  const [placing, setPlacing] = useState(false)
  const [lastOrderSummary, setLastOrderSummary] = useState(null)

  useEffect(() => {
    if (profile) {
      if (!name) setName(profile.full_name || '')
      if (!phone) setPhone(cleanPhone(profile.phone || ''))
    }
  }, [profile])

  useEffect(() => {
    if (!address && userLoc?.fullAddress) {
      setAddress(userLoc.fullAddress)
    }
  }, [userLoc])

  if (!cartOpen) return null

  const breakdown = calculateCartBreakdown(cart, fulfillmentType)
  const grandTotal =
    breakdown.subtotal + breakdown.platformFee + breakdown.deliveryFee
  const closedDropItem = cart.find((i) => getDropProgress(i.crop).isClosed)

  const handleAutoFillAddress = async () => {
    setFormError('')
    setLocating(true)
    try {
      const loc = await detectGpsLocation()
      setAddress(loc.fullAddress)
      setUserLoc({
        label: loc.label,
        village: loc.village,
        taluka: loc.taluka,
        district: loc.district,
        state: loc.state,
        fullAddress: loc.fullAddress,
        lat: loc.lat,
        lon: loc.lon,
      })
      notify(`Delivery area filled: ${loc.label}`)
    } catch (err) {
      setFormError(err.message)
      notify(err.message, 'error')
    } finally {
      setLocating(false)
    }
  }

  const handleCheckout = async (e) => {
    e.preventDefault()
    setFormError('')

    if (!sessionUser) {
      notify('Sign in with Google in 1 tap to confirm your order.', 'error')
      setShowAuthModal(true)
      return
    }

    if (closedDropItem) {
      setFormError(
        `Pre-booking for ${closedDropItem.crop.crop_name} Harvest Drop has closed. Remove it to continue.`
      )
      return
    }

    const trimmedName = name.trim()
    const cleanedPhone = cleanPhone(phone)
    const trimmedAddress = address.trim()

    if (trimmedName.length < 2) {
      setFormError('Please enter your full name.')
      return
    }
    if (!isValidPhone(cleanedPhone)) {
      setFormError('Please enter a valid 10-digit mobile number.')
      return
    }
    if (fulfillmentType !== 'Farm Pickup' && trimmedAddress.length < 6) {
      setFormError(
        'Delivery address cannot be empty. Tap "Use GPS" or type your village, taluka, and district.'
      )
      return
    }

    setPlacing(true)
    const itemsPayload = cart.map((item) => ({
      crop_id: item.crop.id,
      quantity_kg: round2(item.qty),
      is_bulk: Boolean(item.isBulk),
      bulk_offer_id: item.bulkOfferId || null,
    }))

    const { data, error } = await supabase.rpc('place_cart_order', {
      p_consumer_name: trimmedName,
      p_consumer_phone: cleanedPhone,
      p_delivery_address:
        fulfillmentType === 'Farm Pickup'
          ? `Farm-Gate Pickup (${trimmedAddress || 'Self Pickup'})`
          : trimmedAddress,
      p_payment_mode: paymentMode,
      p_fulfillment_type: fulfillmentType,
      p_items: itemsPayload,
    })

    setPlacing(false)
    if (error) {
      setFormError(error.message)
      notify(error.message, 'error')
      return
    }

    const firstPhone = cart[0]?.crop?.farmer_phone || ''
    const summaryText = cart
      .map(
        (i) =>
          `${i.crop.crop_name} (${formatWeightSmart(i.qty, lang)} @ ₹${formatNum(i.crop.price_per_kg)}/kg)`
      )
      .join(', ')

    setLastOrderSummary({
      groupId: data,
      total: grandTotal,
      summaryText,
      farmerPhone: firstPhone,
      fulfillmentType,
    })

    clearCart()
    await fetchAllData()
    notify('Direct farm order confirmed at your agreed price!')
  }

  return (
    <div className="fixed inset-0 z-50 h-[100dvh] bg-[#163020]/50 backdrop-blur-xs flex justify-end">
      <div className="bg-[#FAF8F5] w-full max-w-md h-[100dvh] max-h-[100dvh] flex flex-col shadow-2xl border-l border-[#E8E3DA]">
        {/* Header */}
        <div className="px-5 py-4 bg-white border-b border-[#E8E3DA] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#EFECE6] text-[#163020] flex items-center justify-center">
              <ShoppingBag className="w-4 h-4 text-[#D96B27]" />
            </span>
            <div>
              <h2 className="font-editorial text-lg font-extrabold text-[#163020] leading-tight">
                Your Farm Basket
              </h2>
              <p className="text-[11px] font-semibold text-[#526056]">
                {cart.length} {cart.length === 1 ? 'harvest' : 'harvests'}{' '}
                selected
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setLastOrderSummary(null)
              setFormError('')
              setCartOpen(false)
            }}
            className="p-2 rounded-xl hover:bg-[#EFECE6] text-[#526056] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-4">
          {lastOrderSummary ? (
            <div className="bg-white border border-[#E8E3DA] rounded-3xl p-6 text-center space-y-3.5 shadow-xs">
              <CheckCircle className="w-12 h-12 text-[#163020] mx-auto" />
              <h3 className="font-editorial text-xl font-extrabold text-[#163020]">
                Order Placed Directly With Farm
              </h3>
              <p className="text-xs text-[#526056] leading-relaxed">
                Items:{' '}
                <strong className="text-[#163020]">
                  {lastOrderSummary.summaryText}
                </strong>
                <br />
                Mode:{' '}
                <strong className="text-[#163020]">
                  {lastOrderSummary.fulfillmentType}
                </strong>{' '}
                • Total:{' '}
                <strong className="text-[#163020]">
                  ₹{lastOrderSummary.total}
                </strong>
              </p>

              {lastOrderSummary.farmerPhone && (
                <a
                  href={`https://wa.me/91${cleanPhone(lastOrderSummary.farmerPhone)}?text=${encodeURIComponent(
                    `Namaste! I just placed an Agro Setu order (${lastOrderSummary.summaryText}) for ₹${lastOrderSummary.total} (${lastOrderSummary.fulfillmentType}).`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full min-h-11 px-4 rounded-xl bg-[#163020] hover:bg-emerald-950 text-white text-xs font-bold flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  Notify Farmer on WhatsApp
                </a>
              )}

              <button
                type="button"
                onClick={() => {
                  setLastOrderSummary(null)
                  setCartOpen(false)
                  navigate('/orders')
                }}
                className="w-full min-h-11 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white text-xs font-bold cursor-pointer"
              >
                Track My Orders →
              </button>
            </div>
          ) : cart.length === 0 ? (
            <div className="bg-white rounded-3xl border border-[#E8E3DA] text-center py-14 px-6 text-[#526056] text-sm">
              <ShoppingBag className="w-10 h-10 mx-auto text-[#D8D2C5] mb-3" />
              <p className="font-bold text-[#163020]">
                Your farm basket is empty
              </p>
              <p className="text-xs mt-1">
                Add fresh harvests or pre-book a Harvest Drop directly from
                nearby farms.
              </p>
            </div>
          ) : (
            <>
              {/* 1-Tap Sign In Callout for Guests */}
              {!sessionUser && (
                <div className="p-3.5 rounded-2xl bg-[#EFECE6] border border-[#D8D2C5] flex items-center justify-between gap-3">
                  <div className="text-xs text-[#163020]">
                    <div className="font-bold">Sign in to confirm order</div>
                    <div className="text-[#526056]">
                      1-tap Google login auto-fills your details.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAuthModal(true)}
                    className="shrink-0 min-h-10 px-3.5 rounded-xl bg-[#163020] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    Sign In
                  </button>
                </div>
              )}

              {/* Community Free-Delivery Unlocked Banner */}
              {breakdown.hasDropFreeDelivery &&
                fulfillmentType !== 'Farm Pickup' && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-extrabold text-emerald-900 flex items-center gap-2">
                    <Flame className="w-4 h-4 text-[#D96B27] shrink-0" />
                    Community Harvest Drop goal reached — FREE delivery unlocked!
                  </div>
                )}

              {/* Closed Drop Warning */}
              {closedDropItem && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Pre-booking for{' '}
                    <strong>{closedDropItem.crop.crop_name}</strong> has closed.
                    Remove it from your basket to check out remaining items.
                  </span>
                </div>
              )}

              {/* Cart Items */}
              <div className="space-y-3">
                {cart.map(({ crop, qty, isBulk, bulkOfferId }) => {
                  const step = isBulk ? 20 : 1
                  const drop = getDropProgress(crop)
                  return (
                    <div
                      key={crop.id}
                      className={`p-3.5 rounded-2xl border bg-white flex items-center justify-between gap-3 ${
                        drop.isClosed
                          ? 'border-rose-300 bg-rose-50/40'
                          : 'border-[#E8E3DA]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-sm text-[#163020] truncate">
                            {getLocalizedCropName(crop, lang)}
                          </span>
                          {drop.isDrop && (
                            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#D96B27]/15 text-[#D96B27] text-[10px] font-extrabold">
                              <Flame className="w-2.5 h-2.5" />
                              {drop.isClosed ? 'Closed' : 'Drop'}
                            </span>
                          )}
                          {bulkOfferId ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-extrabold">
                              Accepted Bid
                            </span>
                          ) : isBulk ? (
                            <span className="px-2 py-0.5 rounded-full bg-blue-100 text-[#1E3A5F] text-[10px] font-extrabold">
                              Wholesale -12%
                            </span>
                          ) : null}
                        </div>
                        <div className="text-xs text-[#526056] truncate">
                          {crop.farmer_name} • ₹{formatNum(crop.price_per_kg)}
                          /kg (₹
                          {formatNum(round2(Number(crop.price_per_kg) * 20))}
                          /Man)
                        </div>
                        <div className="text-[11px] font-semibold text-[#526056]">
                          {formatWeightSmart(qty, lang)}
                        </div>
                        <div className="text-xs font-extrabold text-[#D96B27] mt-0.5">
                          ₹{Math.round(round2(qty) * round2(crop.price_per_kg))}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {bulkOfferId ? (
                          <span className="px-2.5 py-1 rounded-lg bg-[#FAF8F5] border border-[#E8E3DA] text-xs font-extrabold text-[#1E3A5F]">
                            {formatNum(qty)} kg
                          </span>
                        ) : (
                          <>
                            <button
                              type="button"
                              title={`-${step} kg`}
                              onClick={() => updateCartQty(crop.id, -step)}
                              className="w-8 h-8 rounded-lg bg-[#FAF8F5] border border-[#E8E3DA] flex items-center justify-center hover:border-[#163020] cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5 text-[#163020]" />
                            </button>
                            <span className="text-xs font-extrabold w-12 text-center text-[#163020]">
                              {formatNum(qty)} kg
                            </span>
                            <button
                              type="button"
                              title={`+${step} kg`}
                              onClick={() => updateCartQty(crop.id, step)}
                              className="w-8 h-8 rounded-lg bg-[#FAF8F5] border border-[#E8E3DA] flex items-center justify-center hover:border-[#163020] cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5 text-[#163020]" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => removeFromCart(crop.id)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Fulfillment Selector */}
              <div className="space-y-2 pt-1">
                <label className="text-[11px] font-extrabold text-[#526056] uppercase tracking-wide">
                  Choose Fulfillment Mode
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setFulfillmentType('Farm Pickup')}
                    className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                      fulfillmentType === 'Farm Pickup'
                        ? 'bg-[#163020] border-[#163020] text-[#FAF8F5]'
                        : 'bg-white border-[#E8E3DA] text-[#163020] hover:border-[#163020]'
                    }`}
                  >
                    <Store
                      className={`w-4 h-4 mb-1.5 ${
                        fulfillmentType === 'Farm Pickup'
                          ? 'text-[#D96B27]'
                          : 'text-[#163020]'
                      }`}
                    />
                    <div className="text-xs font-extrabold">Farm Pickup</div>
                    <div
                      className={`text-[11px] font-semibold ${
                        fulfillmentType === 'Farm Pickup'
                          ? 'text-[#D8E2DC]'
                          : 'text-[#526056]'
                      }`}
                    >
                      ₹0 Delivery Fee
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFulfillmentType('Scheduled Delivery')}
                    className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                      fulfillmentType === 'Scheduled Delivery'
                        ? 'bg-[#163020] border-[#163020] text-[#FAF8F5]'
                        : 'bg-white border-[#E8E3DA] text-[#163020] hover:border-[#163020]'
                    }`}
                  >
                    <Truck
                      className={`w-4 h-4 mb-1.5 ${
                        fulfillmentType === 'Scheduled Delivery'
                          ? 'text-[#D96B27]'
                          : 'text-[#163020]'
                      }`}
                    />
                    <div className="text-xs font-extrabold">Batch Delivery</div>
                    <div
                      className={`text-[11px] font-semibold ${
                        fulfillmentType === 'Scheduled Delivery'
                          ? 'text-[#D8E2DC]'
                          : 'text-[#526056]'
                      }`}
                    >
                      {breakdown.hasDropFreeDelivery
                        ? 'FREE (Drop Unlocked!)'
                        : 'Free ≥ ₹500 (else ₹30)'}
                    </div>
                  </button>
                </div>
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800">
                  {formError}
                </div>
              )}

              {/* Checkout Form with 1-Tap GPS Auto-Fill */}
              <form
                id="cart-checkout-form"
                onSubmit={handleCheckout}
                className="space-y-2.5 pt-1"
              >
                <input
                  required
                  placeholder={t.yourName}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-11 px-3.5 bg-white border border-[#D8D2C5] rounded-xl text-sm text-[#163020]"
                />
                <input
                  required
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="10-Digit Mobile Number"
                  value={phone}
                  onChange={(e) => setPhone(cleanPhone(e.target.value))}
                  className="w-full min-h-11 px-3.5 bg-white border border-[#D8D2C5] rounded-xl text-sm text-[#163020]"
                />

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[#526056]">
                      {fulfillmentType === 'Farm Pickup'
                        ? 'Pickup Time Note'
                        : 'Delivery Address (Village, Taluka, District) *'}
                    </span>
                    {fulfillmentType !== 'Farm Pickup' && (
                      <button
                        type="button"
                        disabled={locating}
                        onClick={handleAutoFillAddress}
                        className="px-2.5 py-1 rounded-lg bg-[#EFECE6] hover:bg-[#E8E3DA] text-[#163020] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                      >
                        {locating ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Navigation className="w-3 h-3 text-[#D96B27]" />
                        )}
                        {locating ? 'Locating...' : 'Use GPS'}
                      </button>
                    )}
                  </div>
                  <textarea
                    required={fulfillmentType !== 'Farm Pickup'}
                    rows={2}
                    placeholder={
                      fulfillmentType === 'Farm Pickup'
                        ? 'Pickup time note (e.g., Tomorrow 8 AM)'
                        : 'Tap "Use GPS" or type house/street, village, taluka, district'
                    }
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#D8D2C5] rounded-xl text-sm text-[#163020]"
                  />
                </div>

                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  className="w-full min-h-11 px-3.5 bg-white border border-[#D8D2C5] rounded-xl text-sm font-semibold text-[#163020]"
                >
                  <option value="COD">{t.cod}</option>
                  <option value="UPI on Delivery">{t.upi}</option>
                </select>
              </form>
            </>
          )}
        </div>

        {/* Footer Totals */}
        {cart.length > 0 && !lastOrderSummary && (
          <div className="p-5 pb-safe border-t border-[#E8E3DA] bg-white space-y-3 shrink-0">
            <div className="text-xs space-y-1.5 text-[#526056]">
              <div className="flex justify-between">
                <span>100% Direct to Farmer</span>
                <span className="font-bold text-[#163020]">
                  ₹{breakdown.subtotal}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Agro Setu Platform Fee (5%)</span>
                <span>₹{breakdown.platformFee}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery ({fulfillmentType})</span>
                <span
                  className={
                    breakdown.deliveryFee === 0
                      ? 'text-emerald-800 font-bold'
                      : ''
                  }
                >
                  {breakdown.deliveryFee === 0
                    ? breakdown.hasDropFreeDelivery &&
                      fulfillmentType !== 'Farm Pickup'
                      ? 'FREE (Drop Unlocked)'
                      : 'FREE'
                    : `₹${breakdown.deliveryFee}`}
                </span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-[#163020] pt-2 border-t border-[#E8E3DA]">
                <span>{t.totalPayable}</span>
                <span className="text-[#D96B27]">₹{grandTotal}</span>
              </div>
            </div>

            <button
              type="submit"
              form="cart-checkout-form"
              disabled={placing || Boolean(closedDropItem)}
              className="w-full min-h-12 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white font-bold text-sm shadow-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {placing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Confirming Order...
                </>
              ) : (
                `${t.confirmOrder} • ₹${grandTotal}`
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}