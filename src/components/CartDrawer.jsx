import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useApp } from '../context/AppContext'
import { getLocalizedCropName } from '../translations'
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
  const [placing, setPlacing] = useState(false)
  const [lastOrderSummary, setLastOrderSummary] = useState(null)

  useEffect(() => {
    if (profile) {
      if (!name) setName(profile.full_name || '')
      if (!phone) setPhone(profile.phone || '')
    }
  }, [profile])

  if (!cartOpen) return null

  // Exact match with backend place_cart_order fee math
  const breakdown = cart.reduce(
    (acc, item) => {
      const sub = Number(item.qty) * Number(item.crop.price_per_kg)
      const pFee = Math.round(sub * 0.05)
      const dFee = fulfillmentType === 'Farm Pickup' ? 0 : sub >= 500 ? 0 : 30
      return {
        subtotal: acc.subtotal + sub,
        platformFee: acc.platformFee + pFee,
        deliveryFee: acc.deliveryFee + dFee,
      }
    },
    { subtotal: 0, platformFee: 0, deliveryFee: 0 }
  )

  const grandTotal =
    breakdown.subtotal + breakdown.platformFee + breakdown.deliveryFee

  const handleCheckout = async (e) => {
    e.preventDefault()
    if (!sessionUser) {
      notify('Please login or create an account to confirm your order.', 'error')
      setShowAuthModal(true)
      return
    }

    setPlacing(true)
    const itemsPayload = cart.map((item) => ({
      crop_id: item.crop.id,
      quantity_kg: item.qty,
    }))

    const { data, error } = await supabase.rpc('place_cart_order', {
      p_consumer_name: name.trim(),
      p_consumer_phone: phone.trim(),
      p_delivery_address:
        fulfillmentType === 'Farm Pickup'
          ? `Farm-Gate Pickup (${address.trim() || 'Self Pickup'})`
          : address.trim(),
      p_payment_mode: paymentMode,
      p_fulfillment_type: fulfillmentType,
      p_items: itemsPayload,
    })

    setPlacing(false)
    if (error) {
      notify(error.message, 'error')
      return
    }

    const firstPhone = cart[0]?.crop?.farmer_phone || ''
    const summaryText = cart
      .map((i) => `${i.crop.crop_name} (${i.qty} kg)`)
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
    notify('Direct farm order confirmed!')
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex justify-end">
      <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl">
        {/* Header */}
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2 font-extrabold text-slate-900">
            <ShoppingBag className="w-5 h-5 text-emerald-700" />
            <span>Your Farm Basket ({cart.length})</span>
          </div>
          <button
            onClick={() => {
              setLastOrderSummary(null)
              setCartOpen(false)
            }}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {lastOrderSummary ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 text-center space-y-3">
              <CheckCircle className="w-12 h-12 text-emerald-600 mx-auto" />
              <h3 className="text-lg font-extrabold text-emerald-900">
                Order Placed Directly With Farm!
              </h3>
              <p className="text-xs text-slate-700">
                Items: <strong>{lastOrderSummary.summaryText}</strong>
                <br />
                Mode: <strong>{lastOrderSummary.fulfillmentType}</strong> • Total:{' '}
                <strong>₹{lastOrderSummary.total}</strong>
              </p>

              {lastOrderSummary.farmerPhone && (
                <a
                  href={`https://wa.me/91${lastOrderSummary.farmerPhone.replace(/\D/g, '')}?text=${encodeURIComponent(
                    `Namaste! I just placed an Agro Setu order (${lastOrderSummary.summaryText}) for ₹${lastOrderSummary.total} (${lastOrderSummary.fulfillmentType}).`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2.5 px-4 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  Notify Farmer on WhatsApp
                </a>
              )}

              <button
                onClick={() => {
                  setLastOrderSummary(null)
                  setCartOpen(false)
                  navigate('/orders')
                }}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                Track My Orders →
              </button>
            </div>
          ) : cart.length === 0 ? (
            <div className="text-center py-16 text-slate-500 text-sm">
              <ShoppingBag className="w-10 h-10 mx-auto text-slate-300 mb-2" />
              Your farm basket is empty. Add fresh harvests from nearby farms!
            </div>
          ) : (
            <>
              {/* Cart Items */}
              <div className="space-y-3">
                {cart.map(({ crop, qty }) => (
                  <div
                    key={crop.id}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-slate-900 truncate">
                        {getLocalizedCropName(crop, lang)}
                      </div>
                      <div className="text-xs text-slate-500">
                        {crop.farmer_name} • ₹{crop.price_per_kg}/kg
                      </div>
                      <div className="text-xs font-bold text-emerald-700 mt-0.5">
                        ₹{qty * Number(crop.price_per_kg)}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => updateCartQty(crop.id, -1)}
                        className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-extrabold w-10 text-center">
                        {qty} kg
                      </span>
                      <button
                        onClick={() => updateCartQty(crop.id, 1)}
                        className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => removeFromCart(crop.id)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Fulfillment Selector (Smart Delivery Math) */}
              <div className="space-y-2 pt-2">
                <label className="text-xs font-bold text-slate-700 uppercase">
                  Choose Fulfillment Mode
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFulfillmentType('Farm Pickup')}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      fulfillmentType === 'Farm Pickup'
                        ? 'bg-emerald-50 border-emerald-600 text-emerald-900'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    <Store className="w-4 h-4 mb-1 text-emerald-700" />
                    <div className="text-xs font-extrabold">Farm Pickup</div>
                    <div className="text-[11px] text-emerald-700 font-semibold">
                      ₹0 Delivery Fee
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFulfillmentType('Scheduled Delivery')}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      fulfillmentType === 'Scheduled Delivery'
                        ? 'bg-emerald-50 border-emerald-600 text-emerald-900'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    <Truck className="w-4 h-4 mb-1 text-emerald-700" />
                    <div className="text-xs font-extrabold">Batch Delivery</div>
                    <div className="text-[11px] text-slate-500">
                      Free ≥ ₹500 (else ₹30)
                    </div>
                  </button>
                </div>
              </div>

              {/* Checkout Form */}
              <form id="cart-checkout-form" onSubmit={handleCheckout} className="space-y-2.5 pt-1">
                <input
                  required
                  placeholder={t.yourName}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
                <input
                  required
                  placeholder={t.yourPhone}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
                <textarea
                  required={fulfillmentType !== 'Farm Pickup'}
                  rows={2}
                  placeholder={
                    fulfillmentType === 'Farm Pickup'
                      ? 'Pickup time note (e.g., Tomorrow 8 AM)'
                      : t.deliveryAddress
                  }
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm"
                />
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white"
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
          <div className="p-4 border-t border-slate-200 bg-slate-50 space-y-2">
            <div className="text-xs space-y-1 text-slate-600">
              <div className="flex justify-between">
                <span>100% Direct to Farmer</span>
                <span className="font-semibold text-slate-900">₹{breakdown.subtotal}</span>
              </div>
              <div className="flex justify-between">
                <span>Agro Setu Platform Fee (5%)</span>
                <span>₹{breakdown.platformFee}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery ({fulfillmentType})</span>
                <span className={breakdown.deliveryFee === 0 ? 'text-emerald-700 font-bold' : ''}>
                  {breakdown.deliveryFee === 0 ? 'FREE' : `₹${breakdown.deliveryFee}`}
                </span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-slate-900 pt-1 border-t border-slate-200">
                <span>{t.totalPayable}</span>
                <span className="text-emerald-700">₹{grandTotal}</span>
              </div>
            </div>

            <button
              type="submit"
              form="cart-checkout-form"
              disabled={placing}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow cursor-pointer disabled:opacity-60"
            >
              {placing ? 'Confirming Order...' : `${t.confirmOrder} • ₹${grandTotal}`}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}