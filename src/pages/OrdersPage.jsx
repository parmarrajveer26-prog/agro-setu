import { useMemo, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useApp } from '../context/AppContext'
import {
  formatNum,
  formatWeightSmart,
  round2,
} from '../utils/units'
import {
  CheckCircle,
  Clock,
  RefreshCw,
  Printer,
  Star,
  Lock,
  Search,
  Award,
  ShoppingBag,
  Ban,
  Loader2,
  XCircle,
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
    isFarmer,
    isAdmin,
    setShowAuthModal,
    orders,
    reviews,
    t,
    fetchAllData,
    notify,
  } = useApp()

  const [activeTab, setActiveTab] = useState('purchases') // 'purchases' | 'sales' | 'all'
  const [orderSearch, setOrderSearch] = useState('')
  const [reviewingOrderId, setReviewingOrderId] = useState(null)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [savingReview, setSavingReview] = useState(false)
  const [confirmCancelId, setConfirmCancelId] = useState(null)
  const [cancellingId, setCancellingId] = useState(null)

  const purchaseOrders = useMemo(
    () => orders.filter((o) => o.consumer_id === sessionUser?.id),
    [orders, sessionUser?.id]
  )

  const farmSaleOrders = useMemo(
    () => orders.filter((o) => o.farmer_id === sessionUser?.id),
    [orders, sessionUser?.id]
  )

  if (!sessionUser) {
    return (
      <div className="bg-white rounded-3xl border border-[#E8E3DA] p-10 max-w-lg mx-auto text-center space-y-3 shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-[#EFECE6] text-[#163020] flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="font-editorial text-2xl font-extrabold text-[#163020]">
          Sign In to Track Your Orders
        </h2>
        <p className="text-sm text-[#526056]">
          Your order history, printable farm invoices, and verified reviews are
          securely linked to your account.
        </p>
        <button
          type="button"
          onClick={() => setShowAuthModal(true)}
          className="min-h-11 px-6 rounded-xl bg-[#163020] hover:bg-emerald-950 text-white font-bold text-sm cursor-pointer"
        >
          Sign In with Google
        </button>
      </div>
    )
  }

  const handleCancelOrder = async (order) => {
    setCancellingId(order.id)
    const { error } = await supabase.rpc('cancel_buyer_order', {
      p_order_id: order.id,
    })
    setCancellingId(null)
    setConfirmCancelId(null)

    if (error) {
      notify(error.message, 'error')
      return
    }

    notify(`Order for ${order.crop_name} cancelled and stock restored to farm.`)
    await fetchAllData()
  }

  // Opens a clean Printable / Save-as-PDF Farm Invoice
  const handlePrintInvoice = (order) => {
    const pFee = Number(order.platform_fee || 0)
    const dFee = Number(order.delivery_fee || 0)
    const total = Number(order.total_price || 0)
    const farmSubtotal = Math.max(0, total - pFee - dFee)
    const qtyKg = Number(order.quantity_kg || 0)
    const unitRate =
      order.unit_price_per_kg != null
        ? round2(order.unit_price_per_kg)
        : qtyKg > 0
        ? round2(farmSubtotal / qtyKg)
        : 0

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
            body { font-family: 'Plus Jakarta Sans', Arial, sans-serif; padding: 32px; color: #163020; background: #FAF8F5; }
            .sheet { background: #ffffff; border: 1px solid #E8E3DA; border-radius: 16px; padding: 28px; }
            .header { display: flex; justify-content: space-between; border-bottom: 2px solid #163020; padding-bottom: 16px; }
            .brand { font-size: 24px; font-weight: 800; color: #163020; }
            .muted { color: #526056; font-size: 12px; }
            .grid { display: flex; justify-content: space-between; margin-top: 24px; font-size: 13px; }
            table { width: 100%; border-collapse: collapse; margin-top: 24px; font-size: 13px; }
            th, td { border-bottom: 1px solid #E8E3DA; padding: 10px; text-align: left; }
            th { background: #FAF8F5; color: #526056; }
            .right { text-align: right; }
            .totals { margin-top: 18px; width: 280px; margin-left: auto; font-size: 13px; }
            .totals div { display: flex; justify-content: space-between; padding: 5px 0; }
            .grand { font-size: 18px; font-weight: 800; color: #D96B27; border-top: 2px solid #163020; padding-top: 8px; margin-top: 6px; }
            .footer { margin-top: 36px; font-size: 11px; color: #526056; text-align: center; border-top: 1px dashed #D8D2C5; padding-top: 12px; }
          </style>
        </head>
        <body>
          <div class="sheet">
            <div class="header">
              <div>
                <div class="brand">Agro Setu</div>
                <div class="muted">Direct Farm-to-Home &amp; Bulk Trade Marketplace</div>
              </div>
              <div style="text-align:right">
                <div style="font-weight:700; color:#D96B27;">FARM DIRECT INVOICE</div>
                <div class="muted">Invoice #: AS-${order.id.slice(0, 8).toUpperCase()}</div>
                <div class="muted">Date: ${new Date(order.order_date).toLocaleString()}</div>
              </div>
            </div>

            <div class="grid">
              <div>
                <strong>Billed To (Buyer):</strong><br/>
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
                  <th class="right">Agreed Rate</th>
                  <th class="right">Direct Farm Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>${order.crop_name}</td>
                  <td class="right">${formatWeightSmart(qtyKg)}</td>
                  <td class="right">₹${formatNum(unitRate)}/kg</td>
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
        comment:
          comment.trim() || 'Fresh harvest delivered directly from farm!',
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

  const baseList =
    activeTab === 'sales'
      ? farmSaleOrders
      : activeTab === 'all' && isAdmin
      ? orders
      : purchaseOrders

  const filteredOrders = baseList.filter((o) => {
    const q = orderSearch.trim().toLowerCase()
    if (!q) return true
    return (
      (o.crop_name || '').toLowerCase().includes(q) ||
      (o.farmer_name || '').toLowerCase().includes(q) ||
      (o.consumer_name || '').toLowerCase().includes(q) ||
      (o.order_status || '').toLowerCase().includes(q)
    )
  })

  return (
    <div className="space-y-6 pb-20 md:pb-6">
      {/* Header Banner */}
      <section className="bg-[#163020] text-[#FAF8F5] rounded-3xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#D96B27]">
            Direct Farm Dispatch Tracker
          </span>
          <h1 className="font-editorial text-2xl sm:text-4xl font-extrabold mt-1">
            {t.ordersTitle}
          </h1>
          <p className="text-xs sm:text-sm text-[#D8E2DC] mt-1">
            {t.ordersSub}
          </p>
        </div>
        <button
          type="button"
          onClick={fetchAllData}
          className="min-h-10 px-4 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </section>

      {/* Tabs + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {(isFarmer || isAdmin) && (
          <div className="flex flex-wrap items-center gap-1.5 bg-[#EFECE6] border border-[#E8E3DA] p-1 rounded-xl self-start">
            <button
              type="button"
              onClick={() => setActiveTab('purchases')}
              className={`min-h-9 px-3.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                activeTab === 'purchases'
                  ? 'bg-[#163020] text-white'
                  : 'text-[#526056] hover:text-[#163020]'
              }`}
            >
              My Purchases ({purchaseOrders.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('sales')}
              className={`min-h-9 px-3.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                activeTab === 'sales'
                  ? 'bg-[#163020] text-white'
                  : 'text-[#526056] hover:text-[#163020]'
              }`}
            >
              My Farm Sales ({farmSaleOrders.length})
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className={`min-h-9 px-3.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                  activeTab === 'all'
                    ? 'bg-[#163020] text-white'
                    : 'text-[#526056] hover:text-[#163020]'
                }`}
              >
                All Orders ({orders.length})
              </button>
            )}
          </div>
        )}

        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#526056] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={orderSearch}
            onChange={(e) => setOrderSearch(e.target.value)}
            placeholder="Search crop, farmer, buyer, or status..."
            className="w-full min-h-11 pl-10 pr-4 bg-white border border-[#E8E3DA] rounded-xl text-sm text-[#163020] outline-none focus:border-[#163020]"
          />
        </div>
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E8E3DA] p-12 text-center space-y-2">
          <ShoppingBag className="w-9 h-9 text-[#D8D2C5] mx-auto" />
          <p className="text-sm font-bold text-[#163020]">{t.noOrders}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const isCancelled = order.order_status === 'Cancelled'
            const activeStep = ORDER_STEPS.indexOf(order.order_status)
            const existingReview = reviews.find((r) => r.order_id === order.id)
            const canReview =
              order.order_status === 'Delivered' &&
              order.consumer_id === sessionUser.id &&
              !existingReview
            const canCancel =
              order.order_status === 'Order Placed' &&
              (order.consumer_id === sessionUser.id || isAdmin)

            const pFee = Number(order.platform_fee || 0)
            const dFee = Number(order.delivery_fee || 0)
            const farmSub = Math.max(0, Number(order.total_price || 0) - pFee - dFee)
            const unitRate =
              order.unit_price_per_kg != null
                ? round2(order.unit_price_per_kg)
                : Number(order.quantity_kg) > 0
                ? round2(farmSub / Number(order.quantity_kg))
                : null

            return (
              <div
                key={order.id}
                className="bg-white rounded-3xl border border-[#E8E3DA] p-5 sm:p-6 shadow-xs space-y-4"
              >
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <div className="font-editorial text-xl font-extrabold text-[#163020] flex flex-wrap items-center gap-2">
                      <span>
                        {order.crop_name}{' '}
                        <span className="text-[#D96B27]">
                          × {formatWeightSmart(order.quantity_kg)}
                        </span>
                      </span>
                      {order.bulk_offer_id && (
                        <span className="px-2 py-0.5 rounded-full bg-blue-100 text-[#1E3A5F] text-[10px] font-extrabold font-sans">
                          Bulk Bid Deal
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#526056] mt-1">
                      Farm:{' '}
                      <strong className="text-[#163020]">
                        {order.farmer_name}
                      </strong>
                      {unitRate != null && (
                        <>
                          {' '}
                          • Rate:{' '}
                          <strong className="text-[#163020]">
                            ₹{formatNum(unitRate)}/kg (₹
                            {formatNum(round2(unitRate * 20))}/Man)
                          </strong>
                        </>
                      )}
                    </div>
                    <div className="text-xs text-[#526056] mt-0.5">
                      Buyer: <strong className="text-[#163020]">{order.consumer_name}</strong> •{' '}
                      {order.fulfillment_type || 'Scheduled Delivery'} •{' '}
                      <strong className="text-[#163020]">{order.payment_mode}</strong>
                    </div>
                    <div className="text-xs text-[#526056] mt-0.5">
                      {order.delivery_address}
                    </div>
                  </div>

                  <div className="text-right space-y-1.5">
                    <div className="text-2xl font-extrabold text-[#163020]">
                      ₹{order.total_price}
                    </div>
                    <div className="text-[11px] text-[#526056] flex items-center justify-end gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(order.order_date).toLocaleDateString()}
                    </div>
                    <div className="flex flex-wrap justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => handlePrintInvoice(order)}
                        className="min-h-9 px-3 rounded-xl bg-[#EFECE6] hover:bg-[#E8E3DA] text-[#163020] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5 text-[#D96B27]" />
                        Invoice
                      </button>

                      {canCancel && confirmCancelId !== order.id && (
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(order.id)}
                          className="min-h-9 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Inline 2-Tap Cancel Confirmation */}
                {confirmCancelId === order.id && (
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-rose-900">
                      Cancel this order and return{' '}
                      {formatWeightSmart(order.quantity_kg)} back to{' '}
                      {order.farmer_name}?
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmCancelId(null)}
                        className="min-h-9 px-3 rounded-xl bg-white border border-rose-200 text-[#163020] font-bold cursor-pointer"
                      >
                        Keep Order
                      </button>
                      <button
                        type="button"
                        disabled={cancellingId === order.id}
                        onClick={() => handleCancelOrder(order)}
                        className="min-h-9 px-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        {cancellingId === order.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Ban className="w-3.5 h-3.5" />
                        )}
                        Confirm Cancel
                      </button>
                    </div>
                  </div>
                )}

                {/* Status Bar (Cancelled Banner or 4-Step Live Tracker) */}
                {isCancelled ? (
                  <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-extrabold flex items-center gap-2">
                    <XCircle className="w-4 h-4 shrink-0" />
                    Order Cancelled — Stock was restored to the farm.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {ORDER_STEPS.map((step, i) => {
                      const done = i <= activeStep
                      return (
                        <div
                          key={step}
                          className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
                            done
                              ? 'bg-[#163020] border-[#163020] text-[#FAF8F5]'
                              : 'bg-[#FAF8F5] border-[#E8E3DA] text-[#526056]/70'
                          }`}
                        >
                          <CheckCircle
                            className={`w-4 h-4 shrink-0 ${
                              done ? 'text-[#D96B27]' : 'text-[#D8D2C5]'
                            }`}
                          />
                          <span>{step}</span>
                        </div>
                      )
                    })}
                  </div>
                )}

                {/* Verified Buyer Review Section */}
                {existingReview && (
                  <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA] text-xs flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-bold text-[#163020]">
                      <Award className="w-4 h-4 text-[#D96B27]" />
                      Verified Review:{' '}
                      <span className="text-[#D96B27]">
                        {'★'.repeat(existingReview.rating)}
                      </span>
                    </div>
                    <span className="text-[#526056] italic">
                      &quot;{existingReview.comment}&quot;
                    </span>
                  </div>
                )}

                {canReview && reviewingOrderId !== order.id && (
                  <button
                    type="button"
                    onClick={() => {
                      setReviewingOrderId(order.id)
                      setRating(5)
                      setComment('')
                    }}
                    className="min-h-10 px-4 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Star className="w-4 h-4 fill-white" />
                    Rate &amp; Review Freshness (Verified Buyer)
                  </button>
                )}

                {reviewingOrderId === order.id && (
                  <form
                    onSubmit={(e) => handleSubmitReview(e, order)}
                    className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA] space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#163020]">
                        Rate freshness of {order.crop_name}:
                      </span>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            type="button"
                            key={star}
                            onClick={() => setRating(star)}
                            className="cursor-pointer p-0.5"
                          >
                            <Star
                              className={`w-5 h-5 ${
                                star <= rating
                                  ? 'text-[#D96B27] fill-[#D96B27]'
                                  : 'text-[#D8D2C5]'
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
                      className="w-full min-h-11 px-3.5 rounded-xl bg-white border border-[#D8D2C5] text-xs text-[#163020] outline-none focus:border-[#163020]"
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={savingReview}
                        className="min-h-10 px-4 rounded-xl bg-[#163020] hover:bg-emerald-950 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                      >
                        {savingReview
                          ? 'Publishing...'
                          : 'Publish Verified Review'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setReviewingOrderId(null)}
                        className="min-h-10 px-4 rounded-xl bg-white border border-[#D8D2C5] text-[#526056] text-xs font-bold cursor-pointer"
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