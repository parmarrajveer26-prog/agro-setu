import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useApp } from '../context/AppContext'
import { getDistanceKm, getLocalizedCropName } from '../translations'
import { cleanPhone } from '../utils/geo'
import { CATEGORY_STYLE } from '../utils/cropCatalog'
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
  round2,
} from '../utils/units'
import {
  Building2,
  MapPin,
  Calendar,
  Scale,
  Send,
  Loader2,
  CheckCircle,
  MessageCircle,
  Award,
  X,
  Radio,
  Trash2,
} from 'lucide-react'

const COPY = {
  en: {
    eyebrow: 'Live B2B Buyer Tenders',
    title: 'Open Buyer Demands Near You',
    sub: 'Businesses post what they need. Send a sealed farm quote — rival farmers cannot see your price.',
    target: 'Target Budget',
    neededBy: 'Needed by',
    sendQuote: 'Quote My Harvest',
    updateQuote: 'Update Quote',
    withdraw: 'Withdraw',
    submitQuote: 'Send Sealed Quote',
    submitting: 'Sending...',
    linkCrop: 'Link One of Your Active Crops (Optional)',
    noCrop: 'No linked crop',
    yourRate: 'Your Quote Rate',
    supplyQty: 'Quantity You Can Supply',
    notePh: 'Optional note (packaging, moisture, dispatch time)...',
    empty: 'No open B2B buyer demands right now. New tenders will appear here live.',
    myQuoteLabel: 'Your Sealed Quote',
    acceptedBanner: 'Deal Accepted! Buyer WhatsApp Unlocked',
    whatsappBuyer: 'WhatsApp Buyer',
    cancel: 'Cancel',
  },
  gu: {
    eyebrow: 'લાઈવ B2B ખરીદદાર માંગ',
    title: 'તમારી આસપાસની ચાલુ જથ્થાબંધ માંગ',
    sub: 'વેપારીઓ અને હોટેલો તેમની જરૂરિયાત મૂકે છે. તમારો સીધો ભાવ મોકલો — અન્ય ખેડૂતો તમારો ભાવ જોઈ શકશે નહીં.',
    target: 'અંદાજિત ભાવ',
    neededBy: 'જરૂરી તારીખ',
    sendQuote: 'મારો ભાવ મોકલો',
    updateQuote: 'ભાવ બદલો',
    withdraw: 'પાછો ખેંચો',
    submitQuote: 'સીધો ભાવ મોકલો',
    submitting: 'મોકલાઈ રહ્યું છે...',
    linkCrop: 'તમારો પાક જોડો (વૈકલ્પિક)',
    noCrop: 'કોઈ પાક જોડવો નથી',
    yourRate: 'તમારો ભાવ',
    supplyQty: 'તમે આપી શકો તેવો જથ્થો',
    notePh: 'નોંધ (પેકિંગ, જાત, ડિસ્પેચ સમય)...',
    empty: 'હાલ કોઈ ચાલુ B2B માંગ નથી. નવી માંગ અહીં લાઈવ દેખાશે.',
    myQuoteLabel: 'તમારો મોકલેલો ભાવ',
    acceptedBanner: 'સોદો મંજૂર! ખરીદદારનો WhatsApp અનલોક',
    whatsappBuyer: 'ખરીદદારને WhatsApp કરો',
    cancel: 'રદ કરો',
  },
  hi: {
    eyebrow: 'लाइव B2B खरीदार मांग',
    title: 'आपके आस-पास की लाइव थोक मांग',
    sub: 'होटल, मिल और व्यापारी अपनी ज़रूरत डालते हैं। अपना सीलबंद भाव भेजें — दूसरे किसान आपका भाव नहीं देख पाएंगे।',
    target: 'लक्ष्य बजट',
    neededBy: 'आवश्यक तारीख',
    sendQuote: 'मेरा भाव भेजें',
    updateQuote: 'भाव बदलें',
    withdraw: 'वापस लें',
    submitQuote: 'सीलबंद भाव भेजें',
    submitting: 'भेज रहे हैं...',
    linkCrop: 'अपनी सक्रिय फसल जोड़ें (वैकल्पिक)',
    noCrop: 'कोई फसल नहीं जोड़ें',
    yourRate: 'आपका भाव',
    supplyQty: 'आपूर्ति मात्रा',
    notePh: 'नोट (पैकिंग, किस्म, डिस्पैच समय)...',
    empty: 'अभी कोई लाइव B2B मांग नहीं है। नई मांग यहाँ लाइव दिखेगी।',
    myQuoteLabel: 'आपका सीलबंद कोटेशन',
    acceptedBanner: 'सौदा पक्का! खरीदार का WhatsApp अनलॉक',
    whatsappBuyer: 'खरीदार को WhatsApp करें',
    cancel: 'रद्द करें',
  },
}

const QUOTE_BADGE = {
  Pending: 'bg-amber-100 text-amber-900',
  Accepted: 'bg-emerald-700 text-white',
  Declined: 'bg-rose-100 text-rose-800',
  'Not Selected': 'bg-slate-200 text-slate-700',
  Withdrawn: 'bg-slate-100 text-slate-600',
}

export default function FarmerDemandsTab({ crops = [] }) {
  const { sessionUser, profile, lang, t, notify } = useApp()
  const L = COPY[lang] || COPY.en

  const [demands, setDemands] = useState([])
  const [myQuotes, setMyQuotes] = useState({})
  const [loading, setLoading] = useState(true)
  const [activeDemandId, setActiveDemandId] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const [quoteForm, setQuoteForm] = useState({
    unit: 'man',
    price_in_unit: '',
    qty_in_unit: '',
    crop_id: '',
    note: '',
  })

  const loadData = useCallback(async () => {
    const { data: demandRows } = await supabase
      .from('buyer_demands')
      .select('*')
      .in('status', ['Open', 'Awarded'])
      .order('created_at', { ascending: false })
      .limit(50)

    if (Array.isArray(demandRows)) setDemands(demandRows)

    if (sessionUser?.id) {
      const { data: qRows } = await supabase
        .from('demand_quotes')
        .select('*')
        .eq('farmer_id', sessionUser.id)

      if (Array.isArray(qRows)) {
        const map = {}
        qRows.forEach((q) => {
          map[q.demand_id] = q
        })
        setMyQuotes(map)
      }
    }
    setLoading(false)
  }, [sessionUser?.id])

  useEffect(() => {
    loadData()
    const channel = supabase
      .channel('agro-setu-farmer-demands-tab')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'buyer_demands' }, loadData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'demand_quotes' }, loadData)
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [loadData])

  const approvedCrops = useMemo(
    () => crops.filter((c) => c.approval_status === 'Approved'),
    [crops]
  )

  const visibleDemands = useMemo(() => {
    return demands
      .filter((d) => {
        if (d.buyer_id === sessionUser?.id) return false
        if (d.status === 'Open') return true
        return myQuotes[d.id]?.status === 'Accepted'
      })
      .map((d) => ({
        ...d,
        distanceKm: getDistanceKm(
          profile?.farm_lat,
          profile?.farm_lon,
          d.latitude,
          d.longitude
        ),
      }))
      .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999))
  }, [demands, sessionUser?.id, myQuotes, profile?.farm_lat, profile?.farm_lon])

  const openQuoteForm = (demand) => {
    const existing = myQuotes[demand.id]
    const unit = demand.preferred_unit || 'man'
    const basePriceKg = existing?.quoted_price_per_kg ?? demand.target_price_per_kg
    const baseQtyKg = existing?.available_kg ?? demand.quantity_kg

    setActiveDemandId(demand.id)
    setQuoteForm({
      unit,
      price_in_unit: formatNum(priceFromPerKg(basePriceKg, unit)),
      qty_in_unit: formatNum(fromKg(baseQtyKg, unit)),
      crop_id: existing?.crop_id || '',
      note: existing?.note || '',
    })
  }

  const handleUnitChange = (nextUnit) => {
    if (nextUnit === quoteForm.unit) return
    const oldUnit = quoteForm.unit
    setQuoteForm((prev) => ({
      ...prev,
      unit: nextUnit,
      price_in_unit:
        Number(prev.price_in_unit) > 0
          ? formatNum(priceFromPerKg(priceToPerKg(prev.price_in_unit, oldUnit), nextUnit))
          : prev.price_in_unit,
      qty_in_unit:
        Number(prev.qty_in_unit) > 0
          ? formatNum(fromKg(toKg(prev.qty_in_unit, oldUnit), nextUnit))
          : prev.qty_in_unit,
    }))
  }

  const handleCropPick = (cropId) => {
    const picked = approvedCrops.find((c) => c.id === cropId)
    setQuoteForm((prev) => ({
      ...prev,
      crop_id: cropId,
      ...(picked
        ? {
            price_in_unit: formatNum(priceFromPerKg(picked.price_per_kg, prev.unit)),
            qty_in_unit: formatNum(fromKg(picked.stock_kg, prev.unit)),
          }
        : {}),
    }))
  }

  const handleSubmitQuote = async (e, demand) => {
    e.preventDefault()
    const priceKg = priceToPerKg(quoteForm.price_in_unit, quoteForm.unit)
    const availKg = toKg(quoteForm.qty_in_unit, quoteForm.unit)

    if (!Number.isFinite(priceKg) || priceKg <= 0) {
      notify('Enter a valid quote rate greater than ₹0.', 'error')
      return
    }
    if (!Number.isFinite(availKg) || availKg <= 0) {
      notify('Enter the quantity you can supply.', 'error')
      return
    }

    setBusyId(demand.id)
    const existing = myQuotes[demand.id]
    const payload = {
      quoted_price_per_kg: priceKg,
      available_kg: availKg,
      crop_id: quoteForm.crop_id || null,
      note: quoteForm.note.trim() || null,
      status: 'Pending',
      updated_at: new Date().toISOString(),
    }

    const { error } = existing
      ? await supabase.from('demand_quotes').update(payload).eq('id', existing.id)
      : await supabase.from('demand_quotes').insert([
          {
            ...payload,
            demand_id: demand.id,
            farmer_id: sessionUser.id,
            farm_code: profile?.farm_code || null,
            farmer_name: profile?.farm_name?.trim() || profile?.full_name || 'Verified Farm',
            farmer_phone: cleanPhone(profile?.phone || ''),
            village: profile?.farm_village || null,
            district: profile?.farm_district || null,
            latitude: profile?.farm_lat != null ? Number(profile.farm_lat) : null,
            longitude: profile?.farm_lon != null ? Number(profile.farm_lon) : null,
          },
        ])

    setBusyId(null)
    if (error) {
      notify(error.message, 'error')
      return
    }

    setActiveDemandId(null)
    notify(existing ? 'Quote updated!' : 'Sealed quote sent to buyer!')
    loadData()
  }

  const handleWithdraw = async (quote) => {
    setBusyId(quote.demand_id)
    const { error } = await supabase
      .from('demand_quotes')
      .update({ status: 'Withdrawn', updated_at: new Date().toISOString() })
      .eq('id', quote.id)

    setBusyId(null)
    if (error) {
      notify(error.message, 'error')
      return
    }
    notify('Quote withdrawn.')
    loadData()
  }

  return (
    <section className="bg-white rounded-3xl border border-[#E8E3DA] p-5 sm:p-6 shadow-xs space-y-4">
      <div className="space-y-1">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#D96B27]">
          <Radio className="w-3.5 h-3.5 animate-pulse" />
          {L.eyebrow}
        </span>
        <h2 className="font-editorial text-xl sm:text-2xl font-extrabold text-[#163020]">
          {L.title}
        </h2>
        <p className="text-xs text-[#526056]">{L.sub}</p>
      </div>

      {loading ? (
        <div className="py-10 flex justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-[#526056]" />
        </div>
      ) : visibleDemands.length === 0 ? (
        <div className="p-8 rounded-2xl bg-[#FAF8F5] border border-dashed border-[#D8D2C5] text-center text-sm text-[#526056]">
          {L.empty}
        </div>
      ) : (
        <div className="space-y-3.5">
          {visibleDemands.map((d) => {
            const mine = myQuotes[d.id]
            const isOpenForm = activeDemandId === d.id
            const tiers = getPriceTiers(d.target_price_per_kg)
            const emoji = CATEGORY_STYLE[d.category]?.emoji || '🌾'
            const isAccepted = mine?.status === 'Accepted'
            const isBusy = busyId === d.id
            const uShort = getUnitShortLabel(quoteForm.unit, lang)

            return (
              <div
                key={d.id}
                className={`p-4 rounded-2xl border space-y-3 ${
                  isAccepted
                    ? 'bg-emerald-50/75 border-emerald-300'
                    : 'bg-[#FAF8F5] border-[#E8E3DA]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-white border border-[#E8E3DA] flex items-center justify-center text-xl shrink-0">
                      {emoji}
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-bold text-sm text-[#163020] flex flex-wrap items-center gap-1.5">
                        <span>{getLocalizedCropName(d, lang)}</span>
                        <span className="px-2 py-0.5 rounded-full bg-white border border-[#E8E3DA] text-[10px] font-extrabold text-[#526056]">
                          {t[d.category] || d.category}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-[#1E3A5F] flex flex-wrap items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-[#D96B27]" />
                        <span>{d.business_name || d.buyer_name}</span>
                        <span className="text-[#526056]">•</span>
                        <span className="inline-flex items-center gap-0.5 text-[#526056]">
                          <MapPin className="w-3 h-3 text-[#D96B27]" />
                          {d.delivery_location}
                          {d.distanceKm != null ? ` (${d.distanceKm} km)` : ''}
                        </span>
                      </div>
                      <div className="text-xs text-[#526056] flex flex-wrap items-center gap-2.5 pt-0.5">
                        <span className="font-extrabold text-[#163020] inline-flex items-center gap-1">
                          <Scale className="w-3 h-3 text-[#D96B27]" />
                          {formatWeightSmart(d.quantity_kg, lang)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {L.neededBy}: {d.needed_by_date}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Award className="w-3 h-3" />
                          {d.quality_grade}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-[10px] font-bold uppercase text-[#526056]">
                      {L.target}
                    </div>
                    <div className="text-sm font-extrabold text-[#163020]">
                      ₹{tiers.kg}/kg • ₹{tiers.man}/Man
                    </div>
                  </div>
                </div>

                {/* Existing Quote Status Row */}
                {mine && mine.status !== 'Withdrawn' && (
                  <div className="px-3 py-2 rounded-xl bg-white border border-[#E8E3DA] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          QUOTE_BADGE[mine.status] || 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {mine.status}
                      </span>
                      <span className="font-bold text-[#163020]">
                        {L.myQuoteLabel}: ₹{formatNum(mine.quoted_price_per_kg)}/kg
                        {' '}({formatWeightSmart(mine.available_kg, lang)})
                      </span>
                    </div>

                    {isAccepted && d.buyer_phone && (
                      <a
                        href={`https://wa.me/91${cleanPhone(d.buyer_phone)}?text=${encodeURIComponent(
                          `Namaste ${d.buyer_name}! Thank you for accepting my Agro Setu quote for ${d.crop_name} (${formatWeightSmart(d.quantity_kg, 'en')} @ ₹${formatNum(mine.quoted_price_per_kg)}/kg).`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="min-h-8 px-3 rounded-lg bg-[#D96B27] hover:bg-[#c25d1f] text-white text-xs font-bold inline-flex items-center gap-1"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        {L.whatsappBuyer}
                      </a>
                    )}
                  </div>
                )}

                {isAccepted && (
                  <div className="text-xs font-extrabold text-emerald-800 flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4 shrink-0" />
                    {L.acceptedBanner}
                  </div>
                )}

                {/* Action Buttons */}
                {d.status === 'Open' && !isOpenForm && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openQuoteForm(d)}
                      className="min-h-9 px-4 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {mine && mine.status === 'Pending' ? L.updateQuote : L.sendQuote}
                    </button>

                    {mine && mine.status === 'Pending' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleWithdraw(mine)}
                        className="min-h-9 px-3 rounded-xl bg-white border border-rose-200 text-rose-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {L.withdraw}
                      </button>
                    )}
                  </div>
                )}

                {/* 1-Tap Inline Quote Form */}
                {isOpenForm && (
                  <form
                    onSubmit={(e) => handleSubmitQuote(e, d)}
                    className="pt-3 border-t border-[#E8E3DA] space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <select
                        value={quoteForm.crop_id}
                        onChange={(e) => handleCropPick(e.target.value)}
                        className="flex-1 min-w-48 min-h-10 px-3 rounded-xl bg-white border border-[#D8D2C5] text-xs font-bold text-[#163020]"
                      >
                        <option value="">{L.noCrop}</option>
                        {approvedCrops.map((c) => (
                          <option key={c.id} value={c.id}>
                            {getLocalizedCropName(c, lang)} (₹{c.price_per_kg}/kg)
                          </option>
                        ))}
                      </select>

                      <div className="flex gap-1 bg-white p-1 rounded-xl border border-[#E8E3DA]">
                        {UNIT_LIST.map((u) => (
                          <button
                            key={u.id}
                            type="button"
                            onClick={() => handleUnitChange(u.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                              quoteForm.unit === u.id
                                ? 'bg-[#163020] text-white'
                                : 'text-[#526056]'
                            }`}
                          >
                            {getUnitShortLabel(u.id, lang)}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-[#526056] mb-1">
                          {L.yourRate} (₹ / {uShort}) *
                        </label>
                        <input
                          required
                          type="number"
                          step="any"
                          min="0.01"
                          value={quoteForm.price_in_unit}
                          onChange={(e) =>
                            setQuoteForm({ ...quoteForm, price_in_unit: e.target.value })
                          }
                          className="w-full min-h-10 px-3 rounded-xl bg-white border border-[#D8D2C5] text-xs font-bold text-[#163020]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#526056] mb-1">
                          {L.supplyQty} ({uShort}) *
                        </label>
                        <input
                          required
                          type="number"
                          step="any"
                          min="0.01"
                          value={quoteForm.qty_in_unit}
                          onChange={(e) =>
                            setQuoteForm({ ...quoteForm, qty_in_unit: e.target.value })
                          }
                          className="w-full min-h-10 px-3 rounded-xl bg-white border border-[#D8D2C5] text-xs font-bold text-[#163020]"
                        />
                      </div>
                    </div>

                    <input
                      type="text"
                      placeholder={L.notePh}
                      value={quoteForm.note}
                      onChange={(e) => setQuoteForm({ ...quoteForm, note: e.target.value })}
                      className="w-full min-h-10 px-3 rounded-xl bg-white border border-[#D8D2C5] text-xs text-[#163020]"
                    />

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveDemandId(null)}
                        className="min-h-9 px-3 rounded-xl bg-white border border-[#D8D2C5] text-xs font-bold text-[#526056] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        {L.cancel}
                      </button>
                      <button
                        type="submit"
                        disabled={isBusy}
                        className="min-h-9 px-4 rounded-xl bg-[#163020] hover:bg-emerald-950 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Send className="w-3.5 h-3.5 text-[#D96B27]" />
                        )}
                        {isBusy ? L.submitting : L.submitQuote}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}