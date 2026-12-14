import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useApp } from '../context/AppContext'
import { getDistanceKm, getLocalizedCropName } from '../translations'
import {
  Building2,
  MapPin,
  Package,
  MessageSquare,
  CheckCircle2,
  Clock,
  MessageCircle,
  Loader2,
  X,
  ShoppingBag,
  Check,
} from 'lucide-react'

const STATUS_STYLE = {
  Pending: 'bg-amber-100 text-amber-900',
  Accepted: 'bg-emerald-100 text-emerald-900',
  Countered: 'bg-blue-100 text-[#1E3A5F]',
  Declined: 'bg-rose-100 text-rose-800',
  Ordered: 'bg-[#EFECE6] text-[#163020]',
}

export default function BulkTradePage() {
  const {
    crops,
    userLoc,
    lang,
    addToCart,
    notify,
    sessionUser,
    profile,
    setShowAuthModal,
  } = useApp()

  const [selectedGrade, setSelectedGrade] = useState('All')
  const [offerCrop, setOfferCrop] = useState(null)
  const [offerPrice, setOfferPrice] = useState('')
  const [offerQty, setOfferQty] = useState('25')
  const [buyerName, setBuyerName] = useState('')
  const [buyerPhone, setBuyerPhone] = useState('')
  const [buyerBusiness, setBuyerBusiness] = useState('')
  const [buyerNote, setBuyerNote] = useState('')
  const [sending, setSending] = useState(false)

  const [myOffers, setMyOffers] = useState([])
  const [loadingOffers, setLoadingOffers] = useState(false)
  const [actingOfferId, setActingOfferId] = useState(null)

  useEffect(() => {
    if (profile) {
      setBuyerName((prev) => prev || profile.full_name || '')
      setBuyerPhone((prev) => prev || profile.phone || '')
      setBuyerBusiness((prev) => prev || profile.business_name || '')
    }
  }, [profile])

  const fetchMyOffers = useCallback(async () => {
    if (!sessionUser) {
      setMyOffers([])
      return
    }
    setLoadingOffers(true)
    const { data, error } = await supabase
      .from('bulk_offers')
      .select('*')
      .eq('buyer_id', sessionUser.id)
      .order('created_at', { ascending: false })

    if (!error) setMyOffers(data || [])
    setLoadingOffers(false)
  }, [sessionUser])

  useEffect(() => {
    fetchMyOffers()
  }, [fetchMyOffers])

  const bulkLots = useMemo(() => {
    return crops
      .filter((c) => c.approval_status === 'Approved' && Number(c.stock_kg) >= 20)
      .filter((c) => {
        if (selectedGrade === 'All') return true
        const q = selectedGrade.toLowerCase()
        return (
          (c.quality_grade || '').toLowerCase().includes(q) ||
          (c.farming_method || '').toLowerCase().includes(q)
        )
      })
      .map((c) => {
        const basePrice = Number(c.price_per_kg || 0)
        const wholesalePrice = Math.max(1, Math.round(basePrice * 0.88))
        const moq = Math.min(
          Number(c.stock_kg),
          Math.max(20, Number(c.min_order_kg || 20))
        )
        return {
          ...c,
          wholesalePrice,
          moq,
          distanceKm: getDistanceKm(
            userLoc.lat,
            userLoc.lon,
            c.latitude,
            c.longitude
          ),
        }
      })
      .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999))
  }, [crops, selectedGrade, userLoc])

  const openOfferModal = (lot) => {
    if (!sessionUser) {
      notify('Sign in with Google in 1 tap to send a bulk offer.', 'error')
      setShowAuthModal(true)
      return
    }
    setOfferCrop(lot)
    setOfferPrice(String(lot.wholesalePrice))
    setOfferQty(String(lot.moq))
    setBuyerNote('')
  }

  const handleSendOffer = async (e) => {
    e.preventDefault()
    if (!offerCrop || !sessionUser) return

    const qtyNum = Number(offerQty)
    const priceNum = Number(offerPrice)
    if (qtyNum <= 0 || priceNum <= 0) {
      notify('Enter a valid quantity and price.', 'error')
      return
    }

    setSending(true)
    const { error } = await supabase.from('bulk_offers').insert([
      {
        crop_id: offerCrop.id,
        crop_name: offerCrop.crop_name,
        farmer_id: offerCrop.farmer_id || null,
        farmer_name: offerCrop.farmer_name,
        farmer_phone: offerCrop.farmer_phone || null,
        buyer_id: sessionUser.id,
        buyer_name: buyerName.trim() || profile?.full_name || 'Bulk Buyer',
        buyer_phone: buyerPhone.trim() || profile?.phone || null,
        buyer_business: buyerBusiness.trim() || null,
        quantity_kg: qtyNum,
        offered_price_per_kg: priceNum,
        total_offer_amount: qtyNum * priceNum,
        buyer_note: buyerNote.trim() || null,
        status: 'Pending',
      },
    ])

    setSending(false)
    if (error) {
      notify('Could not send offer: ' + error.message, 'error')
      return
    }

    notify(
      `Bulk offer sent to ${offerCrop.farmer_name}: ${qtyNum} kg @ ₹${priceNum}/kg`
    )
    setOfferCrop(null)
    fetchMyOffers()
  }

  // Buyer checks out Accepted bid OR accepts Farmer's Counter bid & checks out at that exact price
  const handleCheckoutOffer = async (offer) => {
    const matchedCrop = crops.find((c) => c.id === offer.crop_id)
    if (!matchedCrop) {
      notify('This harvest listing is no longer available.', 'error')
      return
    }
    if (Number(matchedCrop.stock_kg) <= 0) {
      notify('This harvest is currently out of stock.', 'error')
      return
    }

    const finalPrice =
      offer.status === 'Countered' && offer.counter_price_per_kg
        ? Number(offer.counter_price_per_kg)
        : Number(offer.offered_price_per_kg)
    const qty = Math.min(Number(matchedCrop.stock_kg), Number(offer.quantity_kg))

    if (offer.status === 'Countered') {
      setActingOfferId(offer.id)
      const { error } = await supabase
        .from('bulk_offers')
        .update({
          status: 'Accepted',
          offered_price_per_kg: finalPrice,
          total_offer_amount: qty * finalPrice,
          updated_at: new Date().toISOString(),
        })
        .eq('id', offer.id)

      setActingOfferId(null)
      if (error) {
        notify('Could not confirm counter offer: ' + error.message, 'error')
        return
      }
      await fetchMyOffers()
    }

    addToCart({ ...matchedCrop, price_per_kg: finalPrice }, qty, {
      isBulk: true,
      bulkOfferId: offer.id,
      replaceQty: true,
    })
  }

  const handleDeclineCounter = async (offer) => {
    setActingOfferId(offer.id)
    const { error } = await supabase
      .from('bulk_offers')
      .update({
        status: 'Declined',
        updated_at: new Date().toISOString(),
      })
      .eq('id', offer.id)

    setActingOfferId(null)
    if (error) {
      notify('Could not decline counter offer: ' + error.message, 'error')
      return
    }
    notify('Counter offer declined.')
    fetchMyOffers()
  }

  return (
    <div className="space-y-6 pb-20 md:pb-6">
      {/* Bulk Trade Header */}
      <section className="rounded-3xl bg-[#1E3A5F] text-white p-6 sm:p-9 shadow-sm">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold tracking-wide">
          <Building2 className="w-3.5 h-3.5" />
          AGRO SETU BULK EXCHANGE
        </span>
        <h1 className="font-editorial text-2xl sm:text-4xl font-extrabold mt-3">
          Direct Farm-Gate Wholesale Lots
        </h1>
        <p className="text-blue-100 text-sm sm:text-base mt-2 max-w-2xl">
          Source verified wholesale harvests (20+ kg lots) directly from local
          farms with automatic 12% bulk discounts and live price negotiation.
        </p>

        {/* Grade Filter Pills */}
        <div className="flex flex-wrap gap-2 mt-5">
          {['All', 'Grade A', 'Grade B', 'Organic'].map((grade) => (
            <button
              key={grade}
              type="button"
              onClick={() => setSelectedGrade(grade)}
              className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
                selectedGrade === grade
                  ? 'bg-white text-[#1E3A5F]'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              {grade}
            </button>
          ))}
        </div>
      </section>

      {/* Bulk Lots Grid */}
      {bulkLots.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E8E3DA] p-10 text-center space-y-2">
          <p className="font-bold text-[#163020]">
            No wholesale lots (20+ kg) match this filter right now.
          </p>
          <p className="text-xs text-[#526056]">
            Farmers can list 20+ kg stock in{' '}
            <Link to="/farmer" className="text-[#1E3A5F] font-bold underline">
              Farmer Studio
            </Link>{' '}
            to appear automatically on the Bulk Exchange.
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {bulkLots.map((lot) => {
            const activeOffer = myOffers.find(
              (o) =>
                o.crop_id === lot.id &&
                (o.status === 'Accepted' || o.status === 'Countered')
            )
            const agreedPrice =
              activeOffer?.status === 'Countered' &&
              activeOffer?.counter_price_per_kg
                ? Number(activeOffer.counter_price_per_kg)
                : activeOffer
                ? Number(activeOffer.offered_price_per_kg)
                : null

            return (
              <div
                key={lot.id}
                className="bg-white rounded-3xl border border-[#E8E3DA] overflow-hidden flex flex-col justify-between shadow-xs"
              >
                <div>
                  {lot.image_url && (
                    <Link
                      to={`/crop/${lot.id}`}
                      className="block h-36 overflow-hidden"
                    >
                      <img
                        src={lot.image_url}
                        alt={lot.crop_name}
                        className="w-full h-full object-cover"
                      />
                    </Link>
                  )}

                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-[#1E3A5F] text-[11px] font-extrabold">
                        {lot.quality_grade || 'Grade A'} • MOQ {lot.moq} kg
                      </span>
                      {lot.distanceKm != null && (
                        <span className="text-xs font-semibold text-[#526056] flex items-center gap-1 shrink-0">
                          <MapPin className="w-3.5 h-3.5 text-[#1E3A5F]" />
                          {lot.distanceKm} km
                        </span>
                      )}
                    </div>

                    <div>
                      <Link
                        to={`/crop/${lot.id}`}
                        className="font-editorial text-xl font-bold text-[#163020] hover:text-[#1E3A5F]"
                      >
                        {getLocalizedCropName(lot, lang)}
                      </Link>
                      <p className="text-xs text-[#526056] mt-0.5">
                        {lot.farmer_name} • {lot.village}, {lot.taluka}
                      </p>
                    </div>

                    <div className="p-3 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA] flex items-baseline justify-between">
                      <div>
                        <div className="text-[11px] text-[#526056] font-semibold">
                          {activeOffer
                            ? activeOffer.status === 'Accepted'
                              ? 'Your Accepted Bid'
                              : 'Farmer Counter Offer'
                            : 'Wholesale Rate (12% off)'}
                        </div>
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-2xl font-extrabold text-[#1E3A5F]">
                            ₹{agreedPrice ?? lot.wholesalePrice}
                          </span>
                          <span className="text-xs font-medium text-[#526056]">
                            /kg
                          </span>
                          <span className="text-xs text-slate-400 line-through">
                            ₹{lot.price_per_kg}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[11px] text-[#526056]">
                          {activeOffer ? 'Bid Qty' : 'Available Lot'}
                        </div>
                        <div className="text-sm font-extrabold text-[#163020] flex items-center gap-1 justify-end">
                          <Package className="w-3.5 h-3.5 text-[#1E3A5F]" />
                          {activeOffer ? activeOffer.quantity_kg : lot.stock_kg} kg
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5 grid grid-cols-2 gap-2.5">
                  {activeOffer ? (
                    <button
                      type="button"
                      disabled={actingOfferId === activeOffer.id}
                      onClick={() => handleCheckoutOffer(activeOffer)}
                      className="min-h-11 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      Buy @ ₹{agreedPrice}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        addToCart(
                          { ...lot, price_per_kg: lot.wholesalePrice },
                          lot.moq,
                          { isBulk: true, bulkOfferId: null, replaceQty: true }
                        )
                      }
                      className="min-h-11 rounded-xl bg-[#1E3A5F] hover:bg-slate-900 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Buy Lot
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => openOfferModal(lot)}
                    className="min-h-11 rounded-xl bg-white border border-[#1E3A5F] text-[#1E3A5F] hover:bg-blue-50 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                    {activeOffer ? 'New Bid' : 'Make Offer'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* My Sent Bulk Offers Tracker */}
      {sessionUser && (
        <section className="bg-white rounded-3xl border border-[#E8E3DA] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-editorial text-xl font-extrabold text-[#163020] flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#1E3A5F]" />
              My Sent Bulk Offers ({myOffers.length})
            </h2>
            {loadingOffers && (
              <Loader2 className="w-4 h-4 animate-spin text-[#526056]" />
            )}
          </div>

          {myOffers.length === 0 ? (
            <p className="text-xs text-[#526056]">
              You have not sent any wholesale bids yet. Tap{' '}
              <strong>Make Offer</strong> on any lot above to negotiate directly
              with the farm.
            </p>
          ) : (
            <div className="space-y-3">
              {myOffers.map((offer) => {
                const busy = actingOfferId === offer.id
                const counterTotal = offer.counter_price_per_kg
                  ? Number(offer.quantity_kg) *
                    Number(offer.counter_price_per_kg)
                  : null

                return (
                  <div
                    key={offer.id}
                    className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA] flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[#163020]">
                          {offer.crop_name} — {offer.quantity_kg} kg @ ₹
                          {offer.offered_price_per_kg}/kg
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                            STATUS_STYLE[offer.status] ||
                            'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {offer.status}
                        </span>
                      </div>
                      <div className="text-xs text-[#526056]">
                        Farm: <strong>{offer.farmer_name}</strong> • Total Bid:{' '}
                        <strong className="text-[#1E3A5F]">
                          ₹{offer.total_offer_amount}
                        </strong>
                      </div>
                      {offer.status === 'Countered' &&
                        offer.counter_price_per_kg && (
                          <div className="text-xs font-bold text-[#1E3A5F] mt-1">
                            Farmer Counter Offer: ₹{offer.counter_price_per_kg}
                            /kg (₹{counterTotal} total)
                            {offer.farmer_note ? ` — "${offer.farmer_note}"` : ''}
                          </div>
                        )}
                      {offer.farmer_note && offer.status !== 'Countered' && (
                        <div className="text-xs text-[#526056] italic">
                          Farmer note: "{offer.farmer_note}"
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {offer.status === 'Countered' &&
                        offer.counter_price_per_kg && (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleCheckoutOffer(offer)}
                              className="min-h-10 px-3.5 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Accept ₹{offer.counter_price_per_kg}/kg & Checkout
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDeclineCounter(offer)}
                              className="min-h-10 px-3 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 text-xs font-bold cursor-pointer disabled:opacity-60"
                            >
                              Decline
                            </button>
                          </>
                        )}

                      {offer.status === 'Accepted' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleCheckoutOffer(offer)}
                          className="min-h-10 px-3.5 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          Checkout @ ₹{offer.offered_price_per_kg}/kg
                        </button>
                      )}

                      {offer.farmer_phone && (
                        <a
                          href={`https://wa.me/91${offer.farmer_phone.replace(/\D/g, '')}?text=${encodeURIComponent(
                            `Namaste ${offer.farmer_name}! Following up on my Agro Setu bulk offer for ${offer.crop_name} (${offer.quantity_kg} kg @ ₹${offer.offered_price_per_kg}/kg).`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="min-h-10 px-3.5 rounded-xl bg-[#163020] hover:bg-emerald-950 text-white text-xs font-bold flex items-center gap-1.5"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          WhatsApp Farm
                        </a>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      )}

      {/* Make Offer Modal */}
      {offerCrop && (
        <div className="fixed inset-0 z-50 bg-[#163020]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSendOffer}
            className="w-full max-w-md bg-[#FAF8F5] rounded-3xl border border-[#E8E3DA] p-6 shadow-2xl space-y-4 relative"
          >
            <button
              type="button"
              onClick={() => setOfferCrop(null)}
              className="absolute top-4 right-4 p-1.5 rounded-xl hover:bg-[#EFECE6] text-[#526056] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wide text-[#1E3A5F]">
                Direct Farm Negotiation
              </span>
              <h3 className="font-editorial text-xl font-bold text-[#163020] mt-0.5">
                Offer for {offerCrop.crop_name}
              </h3>
              <p className="text-xs text-[#526056]">
                Farm: <strong>{offerCrop.farmer_name}</strong> (
                {offerCrop.village}) • Available:{' '}
                <strong>{offerCrop.stock_kg} kg</strong>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#163020] mb-1">
                  Quantity (kg)
                </label>
                <input
                  type="number"
                  min={offerCrop.moq}
                  max={offerCrop.stock_kg}
                  required
                  value={offerQty}
                  onChange={(e) => setOfferQty(e.target.value)}
                  className="w-full min-h-11 px-3 rounded-xl bg-white border border-[#D8D2C5] text-sm font-bold text-[#163020]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#163020] mb-1">
                  Your Offer (₹/kg)
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(e.target.value)}
                  className="w-full min-h-11 px-3 rounded-xl bg-white border border-[#D8D2C5] text-sm font-bold text-[#163020]"
                />
              </div>
            </div>

            <div className="p-3 rounded-xl bg-white border border-[#E8E3DA] flex items-center justify-between text-xs">
              <span className="text-[#526056] font-semibold">
                Total Bid Value
              </span>
              <span className="text-base font-extrabold text-[#1E3A5F]">
                ₹{Number(offerQty || 0) * Number(offerPrice || 0)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                required
                placeholder="Your Name"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                className="w-full min-h-11 px-3 rounded-xl bg-white border border-[#D8D2C5] text-xs"
              />
              <input
                required
                placeholder="Mobile Number"
                value={buyerPhone}
                onChange={(e) => setBuyerPhone(e.target.value)}
                className="w-full min-h-11 px-3 rounded-xl bg-white border border-[#D8D2C5] text-xs"
              />
            </div>

            <input
              placeholder="Shop / Business Name (optional)"
              value={buyerBusiness}
              onChange={(e) => setBuyerBusiness(e.target.value)}
              className="w-full min-h-11 px-3 rounded-xl bg-white border border-[#D8D2C5] text-xs"
            />

            <textarea
              rows={2}
              placeholder="Pickup date, transport, or quality note (optional)"
              value={buyerNote}
              onChange={(e) => setBuyerNote(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8D2C5] text-xs"
            />

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setOfferCrop(null)}
                className="flex-1 min-h-11 rounded-xl border border-[#D8D2C5] bg-white text-xs font-bold text-[#526056] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={sending}
                className="flex-1 min-h-11 rounded-xl bg-[#1E3A5F] hover:bg-slate-900 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {sending ? 'Sending...' : 'Send Live Offer'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}