import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useApp } from '../context/AppContext'
import { getDistanceKm, getLocalizedCropName } from '../translations'
import { cleanPhone, isValidPhone } from '../utils/geo'
import {
  UNIT_LIST,
  getUnitShortLabel,
  toKg,
  fromKg,
  priceToPerKg,
  priceFromPerKg,
  formatNum,
  formatWeightSmart,
  getPriceTiers,
  getWholesalePricePerKg,
  getBulkMoqKg,
  round2,
} from '../utils/units'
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
  Ban,
} from 'lucide-react'

const STATUS_STYLE = {
  Pending: 'bg-amber-100 text-amber-900',
  Accepted: 'bg-emerald-100 text-emerald-900',
  Countered: 'bg-blue-100 text-[#1E3A5F]',
  Declined: 'bg-rose-100 text-rose-800',
  Ordered: 'bg-[#EFECE6] text-[#163020]',
  Cancelled: 'bg-slate-200 text-slate-700',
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
  const [displayUnit, setDisplayUnit] = useState('man') // Default wholesale view: Man (20 kg)

  // Make Offer Modal State (3-Unit Aware)
  const [offerCrop, setOfferCrop] = useState(null)
  const [offerUnit, setOfferUnit] = useState('man')
  const [offerPrice, setOfferPrice] = useState('')
  const [offerQty, setOfferQty] = useState('')
  const [buyerName, setBuyerName] = useState('')
  const [buyerPhone, setBuyerPhone] = useState('')
  const [buyerBusiness, setBuyerBusiness] = useState('')
  const [buyerNote, setBuyerNote] = useState('')
  const [offerError, setOfferError] = useState('')
  const [sending, setSending] = useState(false)

  const [myOffers, setMyOffers] = useState([])
  const [loadingOffers, setLoadingOffers] = useState(false)
  const [actingOfferId, setActingOfferId] = useState(null)

  useEffect(() => {
    if (profile) {
      setBuyerName((prev) => prev || profile.full_name || '')
      setBuyerPhone((prev) => prev || cleanPhone(profile.phone || ''))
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
        const basePrice = round2(c.price_per_kg || 0)
        const wholesalePrice = getWholesalePricePerKg(basePrice)
        const moq = getBulkMoqKg(c.stock_kg, c.min_order_kg)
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
    const startUnit = displayUnit || 'man'
    setOfferCrop(lot)
    setOfferUnit(startUnit)
    setOfferPrice(formatNum(priceFromPerKg(lot.wholesalePrice, startUnit)))
    setOfferQty(formatNum(fromKg(lot.moq, startUnit)))
    setBuyerNote('')
    setOfferError('')
  }

  const handleOfferUnitSwitch = (nextUnit) => {
    if (nextUnit === offerUnit) return
    if (offerQty && Number(offerQty) > 0) {
      setOfferQty(formatNum(fromKg(toKg(offerQty, offerUnit), nextUnit)))
    }
    if (offerPrice && Number(offerPrice) > 0) {
      setOfferPrice(
        formatNum(priceFromPerKg(priceToPerKg(offerPrice, offerUnit), nextUnit))
      )
    }
    setOfferUnit(nextUnit)
    setOfferError('')
  }

  const modalQtyKg =
    Number(offerQty) > 0 ? toKg(offerQty, offerUnit) : 0
  const modalPriceKg =
    Number(offerPrice) > 0 ? priceToPerKg(offerPrice, offerUnit) : 0
  const modalTotal = Math.round(modalQtyKg * modalPriceKg)

  const handleSendOffer = async (e) => {
    e.preventDefault()
    setOfferError('')
    if (!offerCrop || !sessionUser) return

    const qtyKg = toKg(offerQty, offerUnit)
    const priceKg = priceToPerKg(offerPrice, offerUnit)
    const cleanedPhone = cleanPhone(buyerPhone)

    if (!Number.isFinite(qtyKg) || qtyKg < offerCrop.moq) {
      setOfferError(
        `Minimum wholesale bid is ${formatWeightSmart(offerCrop.moq)}.`
      )
      return
    }
    if (qtyKg > Number(offerCrop.stock_kg)) {
      setOfferError(
        `Only ${formatWeightSmart(offerCrop.stock_kg)} available in this lot.`
      )
      return
    }
    if (!Number.isFinite(priceKg) || priceKg <= 0) {
      setOfferError('Enter a valid offer price.')
      return
    }
    if (buyerName.trim().length < 2) {
      setOfferError('Please enter your name.')
      return
    }
    if (!isValidPhone(cleanedPhone)) {
      setOfferError('Please enter a valid 10-digit mobile number.')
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
        buyer_name: buyerName.trim(),
        buyer_phone: cleanedPhone,
        buyer_business: buyerBusiness.trim() || null,
        quantity_kg: qtyKg,
        offered_price_per_kg: priceKg,
        total_offer_amount: Math.round(qtyKg * priceKg),
        buyer_note: buyerNote.trim() || null,
        status: 'Pending',
      },
    ])

    setSending(false)
    if (error) {
      setOfferError(error.message)
      notify('Could not send offer: ' + error.message, 'error')
      return
    }

    notify(
      `Bulk offer sent to ${offerCrop.farmer_name}: ${formatWeightSmart(qtyKg)} @ ₹${formatNum(priceKg)}/kg`
    )
    setOfferCrop(null)
    fetchMyOffers()
  }

  const handleCheckoutOffer = async (offer) => {
    const matchedCrop = crops.find((c) => c.id === offer.crop_id)
    if (!matchedCrop) {
      notify('This harvest listing is no longer available.', 'error')
      return
    }
    if (Number(matchedCrop.stock_kg) < Number(offer.quantity_kg)) {
      notify(
        `Only ${formatWeightSmart(matchedCrop.stock_kg)} left in stock for this lot.`,
        'error'
      )
      return
    }

    const finalPrice =
      offer.status === 'Countered' && offer.counter_price_per_kg
        ? round2(offer.counter_price_per_kg)
        : round2(offer.offered_price_per_kg)
    const qty = round2(offer.quantity_kg)

    if (offer.status === 'Countered') {
      setActingOfferId(offer.id)
      const { error } = await supabase
        .from('bulk_offers')
        .update({
          status: 'Accepted',
          offered_price_per_kg: finalPrice,
          total_offer_amount: Math.round(qty * finalPrice),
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

  const handleUpdateOfferStatus = async (offer, status, msg) => {
    setActingOfferId(offer.id)
    const { error } = await supabase
      .from('bulk_offers')
      .update({
        status,
        updated_at: new Date().toISOString(),
      })
      .eq('id', offer.id)

    setActingOfferId(null)
    if (error) {
      notify('Could not update offer: ' + error.message, 'error')
      return
    }
    notify(msg)
    fetchMyOffers()
  }

  const boardUnitShort = getUnitShortLabel(displayUnit)

  return (
    <div className="space-y-6 pb-20 md:pb-6">
      {/* Bulk Trade Header with 3-Unit Switcher */}
      <section className="rounded-3xl bg-[#1E3A5F] text-white p-6 sm:p-9 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold tracking-wide">
              <Building2 className="w-3.5 h-3.5" />
              AGRO SETU BULK EXCHANGE
            </span>
            <h1 className="font-editorial text-2xl sm:text-4xl font-extrabold mt-3">
              Direct Farm-Gate Wholesale Lots
            </h1>
            <p className="text-blue-100 text-sm sm:text-base mt-2 max-w-2xl">
              Compare verified wholesale lots (20+ kg / 1+ Man) in kg, Man, or
              Quintal with automatic 12% bulk pricing and direct farm bidding.
            </p>
          </div>

          {/* 3-Unit Display Toggle */}
          <div className="flex items-center gap-1 bg-white/15 p-1 rounded-xl self-start lg:self-auto">
            {UNIT_LIST.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => setDisplayUnit(u.id)}
                className={`min-h-9 px-3 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                  displayUnit === u.id
                    ? 'bg-white text-[#1E3A5F]'
                    : 'text-blue-100 hover:bg-white/10'
                }`}
              >
                {u.id === 'kg'
                  ? 'kg'
                  : u.id === 'man'
                  ? 'Man (20 kg)'
                  : 'Quintal (100 kg)'}
              </button>
            ))}
          </div>
        </div>

        {/* Grade Filter Pills */}
        <div className="flex flex-wrap gap-2">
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
            No wholesale lots (20+ kg / 1+ Man) match this filter right now.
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
            const agreedPriceKg =
              activeOffer?.status === 'Countered' &&
              activeOffer?.counter_price_per_kg
                ? round2(activeOffer.counter_price_per_kg)
                : activeOffer
                ? round2(activeOffer.offered_price_per_kg)
                : null

            const activeRateKg = agreedPriceKg ?? lot.wholesalePrice
            const shownRate = formatNum(
              priceFromPerKg(activeRateKg, displayUnit)
            )
            const shownBaseRate = formatNum(
              priceFromPerKg(lot.price_per_kg, displayUnit)
            )
            const shownQty = formatNum(
              fromKg(
                activeOffer ? activeOffer.quantity_kg : lot.stock_kg,
                displayUnit
              )
            )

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
                        {lot.quality_grade || 'Grade A'} • MOQ{' '}
                        {formatNum(fromKg(lot.moq, displayUnit))}{' '}
                        {boardUnitShort}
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

                    <div className="p-3 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA] space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2">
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
                              ₹{shownRate}
                            </span>
                            <span className="text-xs font-medium text-[#526056]">
                              /{boardUnitShort}
                            </span>
                            <span className="text-xs text-slate-400 line-through">
                              ₹{shownBaseRate}
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[11px] text-[#526056]">
                            {activeOffer ? 'Bid Qty' : 'Available'}
                          </div>
                          <div className="text-sm font-extrabold text-[#163020] flex items-center gap-1 justify-end">
                            <Package className="w-3.5 h-3.5 text-[#1E3A5F]" />
                            {shownQty} {boardUnitShort}
                          </div>
                        </div>
                      </div>
                      <div className="text-[11px] text-[#526056] font-semibold pt-1 border-t border-[#E8E3DA]">
                        ₹{formatNum(activeRateKg)}/kg • ₹
                        {formatNum(round2(activeRateKg * 20))}/Man • ₹
                        {formatNum(round2(activeRateKg * 100))}/Qtl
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
                      Buy @ ₹{shownRate}/{boardUnitShort}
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
                const tiers = getPriceTiers(offer.offered_price_per_kg)
                const counterTotal = offer.counter_price_per_kg
                  ? Math.round(
                      Number(offer.quantity_kg) *
                        Number(offer.counter_price_per_kg)
                    )
                  : null

                return (
                  <div
                    key={offer.id}
                    className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA] flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[#163020]">
                          {offer.crop_name} — {formatWeightSmart(offer.quantity_kg)}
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
                      <div className="text-xs font-bold text-[#1E3A5F]">
                        ₹{tiers.kg}/kg • ₹{tiers.man}/Man • ₹{tiers.quintal}/Qtl
                      </div>
                      <div className="text-xs text-[#526056]">
                        Farm: <strong>{offer.farmer_name}</strong> • Total Bid:{' '}
                        <strong className="text-[#163020]">
                          ₹
                          {Math.round(
                            Number(offer.quantity_kg) *
                              Number(offer.offered_price_per_kg)
                          )}
                        </strong>
                      </div>
                      {offer.status === 'Countered' &&
                        offer.counter_price_per_kg && (
                          <div className="text-xs font-bold text-[#1E3A5F] mt-1">
                            Farmer Counter: ₹
                            {formatNum(offer.counter_price_per_kg)}/kg (₹
                            {formatNum(
                              round2(Number(offer.counter_price_per_kg) * 20)
                            )}
                            /Man • ₹{counterTotal} total)
                            {offer.farmer_note ? ` — "${offer.farmer_note}"` : ''}
                          </div>
                        )}
                      {offer.farmer_note && offer.status !== 'Countered' && (
                        <div className="text-xs text-[#526056] italic">
                          Farmer note: &quot;{offer.farmer_note}&quot;
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {offer.status === 'Pending' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            handleUpdateOfferStatus(
                              offer,
                              'Cancelled',
                              'Pending bulk bid cancelled.'
                            )
                          }
                          className="min-h-10 px-3 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          Cancel Bid
                        </button>
                      )}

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
                              Accept ₹{formatNum(offer.counter_price_per_kg)}/kg
                              &amp; Checkout
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handleUpdateOfferStatus(
                                  offer,
                                  'Declined',
                                  'Counter offer declined.'
                                )
                              }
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
                          Checkout @ ₹{tiers.kg}/kg
                        </button>
                      )}

                      {offer.farmer_phone && (
                        <a
                          href={`https://wa.me/91${cleanPhone(offer.farmer_phone)}?text=${encodeURIComponent(
                            `Namaste ${offer.farmer_name}! Following up on my Agro Setu bulk offer for ${offer.crop_name} (${formatWeightSmart(offer.quantity_kg)} @ ₹${tiers.kg}/kg / ₹${tiers.man}/Man).`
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

      {/* 3-UNIT MAKE OFFER MODAL */}
      {offerCrop && (
        <div className="fixed inset-0 z-50 h-[100dvh] bg-[#163020]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSendOffer}
            className="w-full max-w-md max-h-[92dvh] overflow-y-auto bg-[#FAF8F5] rounded-3xl border border-[#E8E3DA] p-6 shadow-2xl space-y-4 relative"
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
                <strong>{formatWeightSmart(offerCrop.stock_kg)}</strong>
              </p>
            </div>

            {/* Unit Switcher inside Bid Modal */}
            <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-[#E8E3DA]">
              {UNIT_LIST.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => handleOfferUnitSwitch(u.id)}
                  className={`flex-1 min-h-9 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                    offerUnit === u.id
                      ? 'bg-[#1E3A5F] text-white'
                      : 'text-[#526056] hover:text-[#163020]'
                  }`}
                >
                  {u.id === 'kg'
                    ? 'kg'
                    : u.id === 'man'
                    ? 'Man (20 kg)'
                    : 'Quintal'}
                </button>
              ))}
            </div>

            {offerError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800">
                {offerError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#163020] mb-1">
                  Quantity ({getUnitShortLabel(offerUnit)})
                </label>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  required
                  value={offerQty}
                  onChange={(e) => setOfferQty(e.target.value)}
                  className="w-full min-h-11 px-3 rounded-xl bg-white border border-[#D8D2C5] text-sm font-bold text-[#163020]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#163020] mb-1">
                  Your Offer (₹/{getUnitShortLabel(offerUnit)})
                </label>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  required
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(e.target.value)}
                  className="w-full min-h-11 px-3 rounded-xl bg-white border border-[#D8D2C5] text-sm font-bold text-[#163020]"
                />
              </div>
            </div>

            <div className="p-3 rounded-xl bg-white border border-[#E8E3DA] space-y-1 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#526056] font-semibold">
                  Total Bid Value
                </span>
                <span className="text-base font-extrabold text-[#1E3A5F]">
                  ₹{modalTotal}
                </span>
              </div>
              {modalQtyKg > 0 && modalPriceKg > 0 && (
                <div className="text-[11px] text-[#526056]">
                  {formatWeightSmart(modalQtyKg)} @ ₹{formatNum(modalPriceKg)}/kg
                  • ₹{formatNum(round2(modalPriceKg * 20))}/Man • ₹
                  {formatNum(round2(modalPriceKg * 100))}/Qtl
                </div>
              )}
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
                type="tel"
                inputMode="numeric"
                maxLength={10}
                placeholder="10-Digit Mobile"
                value={buyerPhone}
                onChange={(e) => setBuyerPhone(cleanPhone(e.target.value))}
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