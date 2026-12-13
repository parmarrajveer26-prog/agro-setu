import { useState } from 'react'
import { supabase } from '../supabaseClient'
import { useApp } from '../context/AppContext'
import {
  CheckCircle,
  Clock,
  RefreshCw,
  Printer,
  Star,
  Lock,
  Search,
  Award,
} from 'lucide-react'

const ORDER_STEPS = [
  'Order Placed',
  'Packed at Farm',
  'Out for Delivery',
  'Delivered',
]

export default function OrdersPage() {
  const {
    sessionUser,
    profile,
    setShowAuthModal,
    orders,
    reviews,
    t,
    fetchAllData,
    notify,
  } = useApp()

  const [orderSearch, setOrderSearch] = useState('')
  const [reviewingOrderId, setReviewingOrderId] = useState(null)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [savingReview, setSavingReview] = useState(false)

  if (!sessionUser) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-10 max-w-lg mx-auto text-center space-y-3 shadow-xs">
        <Lock className="w-10 h-10 text-emerald-700 mx-auto" />
        <h2 className="text-xl font-extrabold text-slate-900">
          Login to Track Your Orders
        </h2>
        <p className="text-sm text-slate-600">
          Your order history, invoices, and verified reviews are securely linked
          to your account.
        </p>
        <button
          onClick={() => setShowAuthModal(true)}
          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer"
        >
          Login / Create Account
        </button>
      </div>
    )
  }

  // Opens a clean Printable / Save-as-PDF Farm Invoice
  const handlePrintInvoice = (order) => {
    const pFee = Number(order.platform_fee || 0)
    const dFee = Number(order.delivery_fee || 0)
    const total = Number(order.total_price || 0)
    const farmSubtotal = Math.max(0, total - pFee - dFee)

    const win = window.open('', '_blank', 'width=760,height=820')
    if (!win) {
      notify('Please allow popups to print the invoice.', 'error')
      return
    }

    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>Agro Setu Invoice - ${order.id.slice(0, 8).toUpperCase()}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 32px; color: #0f172a; }
            .header { display: flex; justify-content: space-between; border-bottom: 2px solid #059669; padding-bottom: 16px; }
            .brand { font-size: 24px; font-weight: 800; color: #047857; }
            .muted { color: #64748b; font-size: 12px; }
            .grid { display: flex; justify-content: space-between; margin-top: 24px; font-size: 13px; }
            table { width: 100%; border-collapse: collapse; margin-top: 24px; font-size: 13px; }
            th, td { border-bottom: 1px solid #e2e8f0; padding: 10px; text-align: left; }
            th { background: #f8fafc; }
            .right { text-align: right; }
            .totals { margin-top: 18px; width: 280px; margin-left: auto; font-size: 13px; }
            .totals div { display: flex; justify-content: space-between; padding: 5px 0; }
            .grand { font-size: 18px; font-weight: 800; color: #047857; border-top: 2px solid #0f172a; padding-top: 8px; margin-top: 6px; }
            .footer { margin-top: 40px; font-size: 11px; color: #64748b; text-align: center; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="brand">Agro Setu</div>
              <div class="muted">Direct Farm-to-Consumer Agricultural Marketplace</div>
            </div>
            <div style="text-align:right">
              <div style="font-weight:700;">FARM DIRECT INVOICE</div>
              <div class="muted">Invoice #: AS-${order.id.slice(0, 8).toUpperCase()}</div>
              <div class="muted">Date: ${new Date(order.order_date).toLocaleString()}</div>
            </div>
          </div>

          <div class="grid">
            <div>
              <strong>Billed To (Consumer):</strong><br/>
              ${order.consumer_name}<br/>
              Phone: ${order.consumer_phone}<br/>
              ${order.delivery_address}
            </div>
            <div style="text-align:right">
              <strong>Supplied Directly By (Farm):</strong><br/>
              ${order.farmer_name}<br/>
              Fulfillment: ${order.fulfillment_type || 'Scheduled Delivery'}<br/>
              Payment: ${order.payment_mode}
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Crop Harvest</th>
                <th class="right">Quantity</th>
                <th class="right">Direct Farm Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>${order.crop_name}</td>
                <td class="right">${order.quantity_kg} kg</td>
                <td class="right">₹${farmSubtotal}</td>
              </tr>
            </tbody>
          </table>

          <div class="totals">
            <div><span>100% Direct to Farmer</span><span>₹${farmSubtotal}</span></div>
            <div><span>Platform Fee (5%)</span><span>₹${pFee}</span></div>
            <div><span>Delivery Fee</span><span>${dFee === 0 ? 'FREE' : '₹' + dFee}</span></div>
            <div class="grand"><span>Total Payable</span><span>₹${total}</span></div>
          </div>

          <div class="footer">
            Thank you for buying directly from local farmers via Agro Setu.<br/>
            Status: ${order.order_status}
          </div>
          <script>window.onload = () => window.print();</script>
        </body>
      </html>
    `)
    win.document.close()
  }

  const handleSubmitReview = async (e, order) => {
    e.preventDefault()
    setSavingReview(true)

    const { error } = await supabase.from('reviews').insert([
      {
        crop_id: order.crop_id,
        order_id: order.id,
        consumer_id: sessionUser.id,
        consumer_name: profile?.full_name || order.consumer_name,
        rating: Number(rating),
        comment: comment.trim() || 'Fresh harvest delivered directly from farm!',
      },
    ])

    setSavingReview(false)
    if (error) {
      notify(error.message, 'error')
      return
    }

    notify('Verified review published! Thank you for supporting local farmers.')
    setReviewingOrderId(null)
    setRating(5)
    setComment('')
    fetchAllData()
  }

  const filteredOrders = orders.filter((o) => {
    const q = orderSearch.trim().toLowerCase()
    if (!q) return true
    return (
      (o.crop_name || '').toLowerCase().includes(q) ||
      (o.farmer_name || '').toLowerCase().includes(q) ||
      (o.order_status || '').toLowerCase().includes(q)
    )
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {t.ordersTitle}
          </h1>
          <p className="text-sm text-slate-600">{t.ordersSub}</p>
        </div>
        <button
          onClick={fetchAllData}
          className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={orderSearch}
          onChange={(e) => setOrderSearch(e.target.value)}
          placeholder="Search crop, farmer, or status..."
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none"
        />
      </div>

      {filteredOrders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500">
          {t.noOrders}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const activeStep = ORDER_STEPS.indexOf(order.order_status)
            const existingReview = reviews.find((r) => r.order_id === order.id)
            const canReview =
              order.order_status === 'Delivered' &&
              order.consumer_id === sessionUser.id &&
              !existingReview

            return (
              <div
                key={order.id}
                className="bg-white rounded-2xl border border-emerald-100 p-5 shadow-xs space-y-4"
              >
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <div className="text-lg font-extrabold text-slate-900">
                      {order.crop_name}{' '}
                      <span className="text-emerald-700">
                        × {order.quantity_kg} kg
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Farmer: <strong>{order.farmer_name}</strong> • Mode:{' '}
                      <strong>
                        {order.fulfillment_type || 'Scheduled Delivery'}
                      </strong>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {order.delivery_address} • Payment:{' '}
                      <strong>{order.payment_mode}</strong>
                    </div>
                  </div>

                  <div className="text-right space-y-1.5">
                    <div className="text-xl font-extrabold text-emerald-700">
                      ₹{order.total_price}
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center justify-end gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(order.order_date).toLocaleDateString()}
                    </div>
                    <button
                      onClick={() => handlePrintInvoice(order)}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" /> Print / PDF Invoice
                    </button>
                  </div>
                </div>

                {/* 4-Step Live Progress Bar */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {ORDER_STEPS.map((step, i) => {
                    const done = i <= activeStep
                    return (
                      <div
                        key={step}
                        className={`p-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
                          done
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-slate-50 border-slate-200 text-slate-400'
                        }`}
                      >
                        <CheckCircle
                          className={`w-4 h-4 shrink-0 ${
                            done ? 'text-emerald-600' : 'text-slate-300'
                          }`}
                        />
                        <span>{step}</span>
                      </div>
                    )
                  })}
                </div>

                {/* Verified Buyer Review Section */}
                {existingReview && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-bold text-amber-900">
                      <Award className="w-4 h-4 text-amber-600" />
                      Verified Review Posted: {'★'.repeat(existingReview.rating)}
                    </div>
                    <span className="text-slate-700 italic">
                      "{existingReview.comment}"
                    </span>
                  </div>
                )}

                {canReview && reviewingOrderId !== order.id && (
                  <button
                    onClick={() => {
                      setReviewingOrderId(order.id)
                      setRating(5)
                      setComment('')
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Star className="w-4 h-4 fill-slate-950" />
                    Rate & Review Freshness (Verified Buyer)
                  </button>
                )}

                {reviewingOrderId === order.id && (
                  <form
                    onSubmit={(e) => handleSubmitReview(e, order)}
                    className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-slate-900">
                        Rate freshness of {order.crop_name}:
                      </span>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            type="button"
                            key={star}
                            onClick={() => setRating(star)}
                            className="cursor-pointer"
                          >
                            <Star
                              className={`w-5 h-5 ${
                                star <= rating
                                  ? 'text-amber-500 fill-amber-400'
                                  : 'text-slate-300'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      required
                      placeholder="Write a quick note about freshness, taste, or packing..."
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-amber-300 text-xs"
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={savingReview}
                        className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                      >
                        {savingReview ? 'Publishing...' : 'Publish Verified Review'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setReviewingOrderId(null)}
                        className="px-4 py-2 rounded-lg bg-white border border-slate-200 text-slate-600 text-xs font-bold cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}