import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useApp } from '../context/AppContext'
import { getDistanceKm, getLocalizedCropName } from '../translations'
import { detectGpsLocation, cleanPhone, isValidPhone } from '../utils/geo'
import {
  LISTABLE_CATEGORIES,
  CATEGORY_STYLE,
  searchCropCatalog,
  getCatalogDisplayName,
} from '../utils/cropCatalog'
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
  Plus,
  Search,
  MapPin,
  Calendar,
  Scale,
  CheckCircle,
  X,
  Loader2,
  Navigation,
  BadgeCheck,
  MessageCircle,
  QrCode,
  Store,
  Sparkles,
  AlertTriangle,
  Award,
  Users,
  Check,
  Ban,
  Radio,
} from 'lucide-react'

const COPY = {
  en: {
    eyebrow: 'B2B Reverse Demand Board',
    title: 'Post Your Requirement — Verified Farms Compete',
    sub: 'Need bulk produce for a restaurant, hotel, mill, or store? Post your target rate & weight once and receive direct sealed quotes from verified farms.',
    postBtn: 'Post Requirement',
    closeForm: 'Close Form',
    tabOpen: 'Live Open Tenders',
    tabMine: 'My Posted Demands',
    cropLabel: 'Crop Needed *',
    cropPh: 'Type Cotton, Cumin, Mango, Onion...',
    categoryLabel: 'Category',
    unitLabel: 'Preferred Weight Unit',
    qtyLabel: 'Quantity Needed',
    budgetLabel: 'Target Budget Rate',
    minWeightHint: 'Minimum B2B tender weight is 20 kg (1 Man).',
    businessLabel: 'Business / Restaurant / Mill Name',
    businessPh: 'e.g., Patel Spice Mill / Green Leaf Kitchen',
    contactNameLabel: 'Your Name *',
    phoneLabel: '10-Digit Mobile / WhatsApp *',
    locationLabel: 'Delivery City / Area *',
    locationPh: 'e.g., Ahmedabad, Rajkot, Surat...',
    useGps: 'Use GPS',
    neededByLabel: 'Needed By Date *',
    gradeLabel: 'Required Quality Grade',
    notesLabel: 'Packaging / Moisture / Variety Note (Optional)',
    notesPh: 'e.g., Clean sun-dried Grade A lot, 50 kg bags preferred.',
    submitDemand: 'Broadcast Live Requirement',
    submitting: 'Broadcasting...',
    signInPrompt: 'Sign in to post a B2B requirement and review farm quotes.',
    signInBtn: 'Sign In',
    quotesCount: 'Farm Quotes',
    targetBudget: 'Target Budget',
    neededBy: 'Needed by',
    farmerQuoteCta: 'Quote in Farmer Studio →',
    incomingQuotes: 'Incoming Sealed Farm Quotes',
    noQuotesYet: 'Live now! Waiting for nearby verified farms to send quotes.',
    acceptQuote: 'Accept & Lock Deal',
    declineQuote: 'Decline',
    closeDemand: 'Close Tender',
    dealLocked: 'Deal Awarded! Direct WhatsApp Unlocked',
    whatsappWinner: 'WhatsApp Winning Farm',
    viewPassport: 'Passport',
    viewFarm: 'Farm',
    emptyOpen: 'No open B2B requirements right now. Be the first business to post one!',
    emptyMine: 'You have not posted any B2B requirements yet.',
  },
  gu: {
    eyebrow: 'B2B રિવર્સ ડિમાન્ડ બોર્ડ',
    title: 'તમારી જરૂરિયાત મૂકો — ખેડૂતો સીધા ભાવ મોકલશે',
    sub: 'હોટેલ, મિલ, વેપારી કે દુકાન માટે જથ્થાબંધ પાક જોઈએ છે? તમારો ભાવ અને વજન મૂકો અને ચકાસાયેલા ખેડૂતોના સીધા કોટેશન મેળવો.',
    postBtn: 'જરૂરિયાત મૂકો',
    closeForm: 'ફોર્મ બંધ કરો',
    tabOpen: 'ચાલુ જથ્થાબંધ માંગ',
    tabMine: 'મારી મૂકેલી માંગ',
    cropLabel: 'કયો પાક જોઈએ છે? *',
    cropPh: 'કપાસ, જીરું, કેરી, ડુંગળી લખો...',
    categoryLabel: 'કેટેગરી',
    unitLabel: 'માપ પસંદ કરો',
    qtyLabel: 'કુલ જરૂરી જથ્થો',
    budgetLabel: 'અંદાજિત ભાવ',
    minWeightHint: 'જથ્થાબંધ માંગ માટે ઓછામાં ઓછું ૨૦ કિલો (૧ મણ) જરૂરી છે.',
    businessLabel: 'વેપાર / હોટેલ / મિલનું નામ',
    businessPh: 'દા.ત., પટેલ સ્પાઇસ મિલ / ગ્રીન લીફ હોટેલ',
    contactNameLabel: 'તમારું નામ *',
    phoneLabel: '૧૦ અંકનો મોબાઈલ / WhatsApp *',
    locationLabel: 'ડિલિવરી શહેર / વિસ્તાર *',
    locationPh: 'દા.ત., અમદાવાદ, રાજકોટ, સુરત...',
    useGps: 'GPS વાપરો',
    neededByLabel: 'કઈ તારીખ સુધી જોઈએ છે? *',
    gradeLabel: 'જરૂરી ગુણવત્તા ગ્રેડ',
    notesLabel: 'પેકિંગ / જાત વિશે નોંધ (વૈકલ્પિક)',
    notesPh: 'દા.ત., સાફ અને સૂકો ગ્રેડ-A માલ જોઈએ છે.',
    submitDemand: 'જરૂરિયાત લાઈવ મૂકો',
    submitting: 'મૂકાઈ રહ્યું છે...',
    signInPrompt: 'B2B માંગ મૂકવા અને ખેડૂતોના ભાવ જોવા સાઇન ઇન કરો.',
    signInBtn: 'સાઇન ઇન',
    quotesCount: 'ખેડૂત ભાવ',
    targetBudget: 'અંદાજિત ભાવ',
    neededBy: 'જરૂરી તારીખ',
    farmerQuoteCta: 'ખેડૂત સ્ટુડિયોમાં ભાવ મોકલો →',
    incomingQuotes: 'આવેલા ખેડૂતોના ભાવ',
    noQuotesYet: 'લાઈવ છે! નજીકના ખેડૂતોના ભાવની રાહ જોવાઈ રહી છે.',
    acceptQuote: 'મંજૂર કરી સોદો પાક્કો કરો',
    declineQuote: 'નામંજૂર',
    closeDemand: 'માંગ બંધ કરો',
    dealLocked: 'સોદો પાક્કો! ખેડૂતનો WhatsApp અનલોક થયો',
    whatsappWinner: 'ખેડૂતને WhatsApp કરો',
    viewPassport: 'પાસપોર્ટ',
    viewFarm: 'ફાર્મ',
    emptyOpen: 'હાલ કોઈ ચાલુ B2B માંગ નથી. સૌથી પહેલા તમારી જરૂરિયાત મૂકો!',
    emptyMine: 'તમે હજુ કોઈ B2B માંગ મૂકી નથી.',
  },
  hi: {
    eyebrow: 'B2B रिवर्स डिमांड बोर्ड',
    title: 'अपनी ज़रूरत डालें — सत्यापित किसान सीधा भाव भेजेंगे',
    sub: 'होटल, मिल, व्यापारी या स्टोर के लिए थोक फसल चाहिए? अपना बजट और वजन डालें और सीधे किसानों से सीलबंद कोटेशन पाएं।',
    postBtn: 'मांग पोस्ट करें',
    closeForm: 'फ़ॉर्म बंद करें',
    tabOpen: 'लाइव थोक मांग',
    tabMine: 'मेरी पोस्ट की गई मांगें',
    cropLabel: 'कौन-सी फसल चाहिए? *',
    cropPh: 'कपास, जीरा, आम, प्याज लिखें...',
    categoryLabel: 'श्रेणी',
    unitLabel: 'वजन इकाई चुनें',
    qtyLabel: 'कुल आवश्यक मात्रा',
    budgetLabel: 'लक्ष्य बजट भाव',
    minWeightHint: 'थोक मांग के लिए न्यूनतम वजन 20 किग्रा (1 मन) है।',
    businessLabel: 'व्यापार / होटल / मिल का नाम',
    businessPh: 'जैसे, पटेल स्पाइस मिल / ग्रीन लीफ़ किचन',
    contactNameLabel: 'आपका नाम *',
    phoneLabel: '10 अंकों का मोबाइल / WhatsApp *',
    locationLabel: 'डिलीवरी शहर / क्षेत्र *',
    locationPh: 'जैसे, अहमदाबाद, राजकोट, सूरत...',
    useGps: 'GPS लें',
    neededByLabel: 'किस तारीख तक चाहिए? *',
    gradeLabel: 'आवश्यक गुणवत्ता ग्रेड',
    notesLabel: 'पैकिंग / किस्म के बारे में नोट (वैकल्पिक)',
    notesPh: 'जैसे, साफ़ और सूखा ग्रेड-A लॉट चाहिए।',
    submitDemand: 'मांग लाइव करें',
    submitting: 'लाइव हो रहा है...',
    signInPrompt: 'B2B मांग डालने और किसान कोटेशन देखने के लिए साइन इन करें।',
    signInBtn: 'साइन इन',
    quotesCount: 'किसान कोटेशन',
    targetBudget: 'लक्ष्य बजट',
    neededBy: 'आवश्यक तारीख',
    farmerQuoteCta: 'किसान स्टूडियो से भाव भेजें →',
    incomingQuotes: 'आए हुए किसान कोटेशन',
    noQuotesYet: 'लाइव है! नज़दीकी सत्यापित किसानों के भाव का इंतज़ार है।',
    acceptQuote: 'स्वीकार कर सौदा पक्का करें',
    declineQuote: 'अस्वीकार',
    closeDemand: 'मांग बंद करें',
    dealLocked: 'सौदा पक्का! विजेता किसान का WhatsApp अनलॉक',
    whatsappWinner: 'किसान को WhatsApp करें',
    viewPassport: 'पासपोर्ट',
    viewFarm: 'फार्म',
    emptyOpen: 'अभी कोई लाइव B2B मांग नहीं है। सबसे पहले अपनी ज़रूरत डालें!',
    emptyMine: 'आपने अभी तक कोई B2B मांग पोस्ट नहीं की है।',
  },
}

const STATUS_BADGE = {
  Open: 'bg-emerald-100 text-emerald-900',
  Awarded: 'bg-blue-100 text-[#1E3A5F]',
  Closed: 'bg-slate-200 text-slate-700',
}

function getDefaultNeededBy() {
  const dt = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000)
  return dt.toISOString().split('T')[0]
}

export default function ReverseDemandBoard() {
  const {
    sessionUser,
    profile,
    userLoc,
    setUserLoc,
    setShowAuthModal,
    isFarmer,
    lang,
    t,
    notify,
  } = useApp()

  const L = COPY[lang] || COPY.en

  const [demands, setDemands] = useState([])
  const [quotesByDemand, setQuotesByDemand] = useState({})
  const [loading, setLoading] = useState(true)
  const [viewTab, setViewTab] = useState('open') // 'open' | 'mine'
  const [showForm, setShowForm] = useState(false)
  const [catalogOpen, setCatalogOpen] = useState(false)
  const [locating, setLocating] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [busyQuoteId, setBusyQuoteId] = useState(null)
  const [closingDemandId, setClosingDemandId] = useState(null)

  const [form, setForm] = useState({
    crop_name: '',
    crop_name_gu: '',
    crop_name_hi: '',
    category: 'Grains',
    unit: 'man',
    qty_in_unit: '10',
    budget_in_unit: '',
    quality_grade: 'Grade A - Export / Mill Clean',
    business_name: '',
    buyer_name: '',
    buyer_phone: '',
    delivery_location: '',
    latitude: '',
    longitude: '',
    needed_by_date: getDefaultNeededBy(),
    notes: '',
  })

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      buyer_name: prev.buyer_name || profile?.full_name || '',
      business_name: prev.business_name || profile?.business_name || '',
      buyer_phone: prev.buyer_phone || cleanPhone(profile?.phone || ''),
      delivery_location:
        prev.delivery_location || userLoc?.fullAddress || userLoc?.label || '',
      latitude: prev.latitude || userLoc?.lat || '',
      longitude: prev.longitude || userLoc?.lon || '',
    }))
  }, [profile, userLoc])

  const catalogMatches = useMemo(
    () => searchCropCatalog(form.crop_name, 12),
    [form.crop_name]
  )

  const loadBoard = useCallback(async () => {
    const { data: demandRows, error } = await supabase
      .from('buyer_demands')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50)

    if (!error && Array.isArray(demandRows)) {
      setDemands(demandRows)
    }

    if (sessionUser?.id) {
      const { data: quoteRows } = await supabase
        .from('demand_quotes')
        .select('*')
        .order('quoted_price_per_kg', { ascending: true })

      if (Array.isArray(quoteRows)) {
        const grouped = {}
        quoteRows.forEach((q) => {
          if (!grouped[q.demand_id]) grouped[q.demand_id] = []
          grouped[q.demand_id].push(q)
        })
        setQuotesByDemand(grouped)
      }
    } else {
      setQuotesByDemand({})
    }

    setLoading(false)
  }, [sessionUser?.id])

  useEffect(() => {
    loadBoard()

    const channel = supabase
      .channel('agro-setu-reverse-demand-board')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'buyer_demands' },
        loadBoard
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'demand_quotes' },
        loadBoard
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [loadBoard])

  const handleSelectCatalog = (item) => {
    const nextUnit = item.defaultUnit === 'kg' ? 'man' : item.defaultUnit || 'man'
    setForm((prev) => {
      const oldUnit = prev.unit
      const convQty =
        prev.qty_in_unit && Number(prev.qty_in_unit) > 0
          ? formatNum(fromKg(toKg(prev.qty_in_unit, oldUnit), nextUnit))
          : prev.qty_in_unit
      const convPrice =
        prev.budget_in_unit && Number(prev.budget_in_unit) > 0
          ? formatNum(priceFromPerKg(priceToPerKg(prev.budget_in_unit, oldUnit), nextUnit))
          : prev.budget_in_unit

      return {
        ...prev,
        crop_name: item.en,
        crop_name_gu: item.gu,
        crop_name_hi: item.hi,
        category: item.category,
        unit: nextUnit,
        qty_in_unit: convQty,
        budget_in_unit: convPrice,
      }
    })
    setCatalogOpen(false)
    setFormError('')
  }

  const handleUnitChange = (nextUnit) => {
    if (nextUnit === form.unit) return
    const oldUnit = form.unit
    setForm((prev) => ({
      ...prev,
      unit: nextUnit,
      qty_in_unit:
        prev.qty_in_unit && Number(prev.qty_in_unit) > 0
          ? formatNum(fromKg(toKg(prev.qty_in_unit, oldUnit), nextUnit))
          : prev.qty_in_unit,
      budget_in_unit:
        prev.budget_in_unit && Number(prev.budget_in_unit) > 0
          ? formatNum(priceFromPerKg(priceToPerKg(prev.budget_in_unit, oldUnit), nextUnit))
          : prev.budget_in_unit,
    }))
  }

  const handleDetectGps = async () => {
    setFormError('')
    setLocating(true)
    try {
      const loc = await detectGpsLocation()
      setForm((prev) => ({
        ...prev,
        delivery_location: loc.fullAddress || loc.label,
        latitude: loc.lat,
        longitude: loc.lon,
      }))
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
      notify(`Location set: ${loc.label}`)
    } catch (err) {
      setFormError(err.message)
      notify(err.message, 'error')
    } finally {
      setLocating(false)
    }
  }

  const handlePostDemand = async (e) => {
    e.preventDefault()
    setFormError('')

    if (!sessionUser) {
      notify(L.signInPrompt, 'error')
      setShowAuthModal(true)
      return
    }

    const cropName = form.crop_name.trim()
    const qtyKg = toKg(form.qty_in_unit, form.unit)
    const targetPriceKg = priceToPerKg(form.budget_in_unit, form.unit)
    const phoneDigits = cleanPhone(form.buyer_phone)
    const buyerName = form.buyer_name.trim()
    const locationStr = form.delivery_location.trim()

    if (cropName.length < 2) {
      setFormError('Please select or type the crop you need.')
      return
    }
    if (!Number.isFinite(qtyKg) || qtyKg < 20) {
      setFormError(L.minWeightHint)
      return
    }
    if (!Number.isFinite(targetPriceKg) || targetPriceKg <= 0) {
      setFormError('Enter a valid target budget rate greater than ₹0.')
      return
    }
    if (buyerName.length < 2) {
      setFormError('Enter your contact name.')
      return
    }
    if (!isValidPhone(phoneDigits)) {
      setFormError('Enter a valid 10-digit mobile number.')
      return
    }
    if (locationStr.length < 2) {
      setFormError('Enter your delivery city or area.')
      return
    }

    setSubmitting(true)
    const { error } = await supabase.from('buyer_demands').insert([
      {
        buyer_id: sessionUser.id,
        buyer_name: buyerName,
        business_name: form.business_name.trim() || null,
        buyer_phone: phoneDigits,
        crop_name: cropName,
        crop_name_gu: form.crop_name_gu.trim() || cropName,
        crop_name_hi: form.crop_name_hi.trim() || cropName,
        category: form.category,
        quantity_kg: qtyKg,
        preferred_unit: form.unit,
        target_price_per_kg: targetPriceKg,
        quality_grade: form.quality_grade.trim() || 'Grade A',
        delivery_location: locationStr,
        latitude: form.latitude !== '' ? Number(form.latitude) : null,
        longitude: form.longitude !== '' ? Number(form.longitude) : null,
        needed_by_date: form.needed_by_date || getDefaultNeededBy(),
        notes: form.notes.trim() || null,
        status: 'Open',
      },
    ])

    setSubmitting(false)
    if (error) {
      setFormError(error.message)
      notify(error.message, 'error')
      return
    }

    notify('Requirement broadcasted live to nearby farms!')
    setForm((prev) => ({
      ...prev,
      crop_name: '',
      crop_name_gu: '',
      crop_name_hi: '',
      budget_in_unit: '',
      notes: '',
    }))
    setShowForm(false)
    setViewTab('mine')
    loadBoard()
  }

  const handleAcceptQuote = async (quote) => {
    setBusyQuoteId(quote.id)
    const { error } = await supabase.rpc('accept_demand_quote', {
      p_quote_id: quote.id,
    })
    setBusyQuoteId(null)
    if (error) {
      notify(error.message, 'error')
      return
    }
    notify(`Awarded to ${quote.farmer_name}! Direct WhatsApp unlocked.`)
    loadBoard()
  }

  const handleDeclineQuote = async (quote) => {
    setBusyQuoteId(quote.id)
    const { error } = await supabase
      .from('demand_quotes')
      .update({ status: 'Declined', updated_at: new Date().toISOString() })
      .eq('id', quote.id)

    setBusyQuoteId(null)
    if (error) {
      notify(error.message, 'error')
      return
    }
    notify('Quote declined.')
    loadBoard()
  }

  const handleCloseDemand = async (demandId) => {
    setClosingDemandId(demandId)
    const { error } = await supabase
      .from('buyer_demands')
      .update({ status: 'Closed' })
      .eq('id', demandId)

    setClosingDemandId(null)
    if (error) {
      notify(error.message, 'error')
      return
    }
    notify('Requirement closed.')
    loadBoard()
  }

  const openDemands = useMemo(
    () => demands.filter((d) => d.status === 'Open'),
    [demands]
  )
  const myDemands = useMemo(
    () =>
      sessionUser?.id
        ? demands.filter((d) => d.buyer_id === sessionUser.id)
        : [],
    [demands, sessionUser?.id]
  )

  const visibleList = viewTab === 'mine' ? myDemands : openDemands
  const unitShort = getUnitShortLabel(form.unit, lang)
  const previewQtyKg = toKg(form.qty_in_unit, form.unit)
  const previewBudgetKg =
    Number(form.budget_in_unit) > 0
      ? priceToPerKg(form.budget_in_unit, form.unit)
      : 0
  const previewTiers = getPriceTiers(previewBudgetKg)
  const previewTotalVal = Math.round(previewQtyKg * previewBudgetKg)

  const inputClass =
    'w-full min-h-11 px-3.5 bg-white border border-[#D8D2C5] rounded-xl text-sm text-[#163020] outline-none focus:border-[#1E3A5F]'

  return (
    <section className="space-y-5">
      {/* Header Card */}
      <div className="bg-[#1E3A5F] text-white rounded-3xl p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div className="space-y-1.5 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-white/15 text-[11px] font-extrabold uppercase tracking-wider text-orange-200">
            <Radio className="w-3.5 h-3.5 animate-pulse text-[#D96B27]" />
            {L.eyebrow}
          </span>
          <h2 className="font-editorial text-2xl sm:text-3xl font-extrabold leading-tight">
            {L.title}
          </h2>
          <p className="text-xs sm:text-sm text-blue-100 leading-relaxed">
            {L.sub}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!sessionUser) {
              notify(L.signInPrompt, 'error')
              setShowAuthModal(true)
              return
            }
            setShowForm((v) => !v)
          }}
          className="min-h-12 px-5 rounded-2xl bg-[#D96B27] hover:bg-[#c25d1f] text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer shadow-sm"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? L.closeForm : L.postBtn}
        </button>
      </div>

      {/* 15-Second B2B Requirement Form */}
      {showForm && (
        <form
          onSubmit={handlePostDemand}
          className="bg-white rounded-3xl border-2 border-[#1E3A5F]/25 p-5 sm:p-6 shadow-xs space-y-4"
        >
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {formError}
            </div>
          )}

          {/* Row 1: Crop + Category */}
          <div className="grid md:grid-cols-3 gap-3.5 items-start">
            <div className="md:col-span-2 relative">
              <label className="block text-xs font-extrabold text-[#163020] mb-1">
                {L.cropLabel}
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-[#526056] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  required
                  autoComplete="off"
                  placeholder={L.cropPh}
                  value={form.crop_name}
                  onFocus={() => setCatalogOpen(true)}
                  onChange={(e) => {
                    setForm({ ...form, crop_name: e.target.value })
                    setCatalogOpen(true)
                  }}
                  className="w-full min-h-11 pl-10 pr-8 bg-white border border-[#D8D2C5] rounded-xl text-sm font-bold text-[#163020] outline-none focus:border-[#1E3A5F]"
                />
                {form.crop_name && (
                  <button
                    type="button"
                    onClick={() => {
                      setForm((p) => ({
                        ...p,
                        crop_name: '',
                        crop_name_gu: '',
                        crop_name_hi: '',
                      }))
                      setCatalogOpen(true)
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#526056] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {catalogOpen && (
                <div className="absolute left-0 right-0 mt-1.5 bg-white rounded-2xl shadow-xl border border-[#E8E3DA] max-h-60 overflow-y-auto z-30">
                  <div className="px-3 py-1.5 bg-[#FAF8F5] border-b border-[#E8E3DA] flex items-center justify-between text-[11px] font-bold text-[#526056]">
                    <span className="inline-flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-[#D96B27]" />
                      Select from 120+ global crops
                    </span>
                    <button
                      type="button"
                      onClick={() => setCatalogOpen(false)}
                      className="text-[#163020] font-extrabold cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                  {catalogMatches.map((item) => (
                    <button
                      key={`${item.category}-${item.en}`}
                      type="button"
                      onClick={() => handleSelectCatalog(item)}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-[#FAF8F5] border-b border-[#E8E3DA] last:border-b-0 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="text-xs font-bold text-[#163020] truncate">
                        {getCatalogDisplayName(item, lang)}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#EFECE6] text-[#163020] text-[10px] font-extrabold shrink-0">
                        {t[item.category] || item.category}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-[#526056] mb-1">
                {L.categoryLabel}
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className={inputClass}
              >
                {LISTABLE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {t[cat] || cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 2: 3-Unit Switcher + Quantity + Target Budget */}
          <div className="grid sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-[#526056] mb-1">
                {L.unitLabel}
              </label>
              <div className="grid grid-cols-3 gap-1 bg-[#EFECE6] p-1 rounded-xl border border-[#E8E3DA]">
                {UNIT_LIST.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => handleUnitChange(u.id)}
                    className={`min-h-9 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                      form.unit === u.id
                        ? 'bg-[#1E3A5F] text-white'
                        : 'text-[#526056] hover:text-[#163020]'
                    }`}
                  >
                    {getUnitShortLabel(u.id, lang)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#163020] mb-1">
                {L.qtyLabel} ({unitShort}) *
              </label>
              <input
                required
                type="number"
                step="any"
                min="0.2"
                value={form.qty_in_unit}
                onChange={(e) =>
                  setForm({ ...form, qty_in_unit: e.target.value })
                }
                className={inputClass}
              />
              <div className="text-[11px] font-semibold text-[#526056] mt-1">
                = {formatWeightSmart(previewQtyKg, lang)}
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-[#163020] mb-1">
                {L.budgetLabel} (₹ / {unitShort}) *
              </label>
              <input
                required
                type="number"
                step="any"
                min="0.01"
                placeholder={
                  form.unit === 'quintal'
                    ? '4500'
                    : form.unit === 'man'
                    ? '1200'
                    : '60'
                }
                value={form.budget_in_unit}
                onChange={(e) =>
                  setForm({ ...form, budget_in_unit: e.target.value })
                }
                className={inputClass}
              />
              {previewBudgetKg > 0 && (
                <div className="text-[11px] font-bold text-[#1E3A5F] mt-1">
                  ₹{previewTiers.kg}/kg • ₹{previewTiers.man}/Man • Est. ₹
                  {previewTotalVal}
                </div>
              )}
            </div>
          </div>

          {/* Row 3: Business, Contact, Phone */}
          <div className="grid sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-[#526056] mb-1">
                {L.businessLabel}
              </label>
              <input
                placeholder={L.businessPh}
                value={form.business_name}
                onChange={(e) =>
                  setForm({ ...form, business_name: e.target.value })
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#526056] mb-1">
                {L.contactNameLabel}
              </label>
              <input
                required
                value={form.buyer_name}
                onChange={(e) =>
                  setForm({ ...form, buyer_name: e.target.value })
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#526056] mb-1">
                {L.phoneLabel}
              </label>
              <input
                required
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={form.buyer_phone}
                onChange={(e) =>
                  setForm({ ...form, buyer_phone: cleanPhone(e.target.value) })
                }
                className={inputClass}
              />
            </div>
          </div>

          {/* Row 4: Delivery Area + Needed By + Grade */}
          <div className="grid sm:grid-cols-3 gap-3.5">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-[#526056]">
                  {L.locationLabel}
                </label>
                <button
                  type="button"
                  disabled={locating}
                  onClick={handleDetectGps}
                  className="text-[11px] font-extrabold text-[#D96B27] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  {locating ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Navigation className="w-3 h-3" />
                  )}
                  {L.useGps}
                </button>
              </div>
              <input
                required
                placeholder={L.locationPh}
                value={form.delivery_location}
                onChange={(e) =>
                  setForm({ ...form, delivery_location: e.target.value })
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#526056] mb-1">
                {L.neededByLabel}
              </label>
              <input
                required
                type="date"
                value={form.needed_by_date}
                onChange={(e) =>
                  setForm({ ...form, needed_by_date: e.target.value })
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#526056] mb-1">
                {L.gradeLabel}
              </label>
              <input
                value={form.quality_grade}
                onChange={(e) =>
                  setForm({ ...form, quality_grade: e.target.value })
                }
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#526056] mb-1">
              {L.notesLabel}
            </label>
            <textarea
              rows={2}
              placeholder={L.notesPh}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-white border border-[#D8D2C5] rounded-xl text-sm text-[#163020] outline-none focus:border-[#1E3A5F]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-12 rounded-xl bg-[#1E3A5F] hover:bg-slate-900 text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {L.submitting}
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4 text-[#D96B27]" />
                {L.submitDemand}
              </>
            )}
          </button>
        </form>
      )}

      {/* Filter Tabs: Open Tenders vs My Posted Demands */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setViewTab('open')}
          className={`min-h-10 px-4 rounded-xl text-xs font-extrabold transition cursor-pointer ${
            viewTab === 'open'
              ? 'bg-[#1E3A5F] text-white'
              : 'bg-white border border-[#E8E3DA] text-[#526056] hover:text-[#163020]'
          }`}
        >
          {L.tabOpen} ({openDemands.length})
        </button>

        {sessionUser && (
          <button
            type="button"
            onClick={() => setViewTab('mine')}
            className={`min-h-10 px-4 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              viewTab === 'mine'
                ? 'bg-[#1E3A5F] text-white'
                : 'bg-white border border-[#E8E3DA] text-[#526056] hover:text-[#163020]'
            }`}
          >
            {L.tabMine} ({myDemands.length})
          </button>
        )}
      </div>

      {/* Demand Cards */}
      {loading ? (
        <div className="bg-white rounded-3xl border border-[#E8E3DA] p-10 text-center text-sm text-[#526056]">
          Loading live B2B requirements...
        </div>
      ) : visibleList.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-[#D8D2C5] p-8 text-center text-sm text-[#526056]">
          {viewTab === 'mine' ? L.emptyMine : L.emptyOpen}
        </div>
      ) : (
        <div className="grid gap-4">
          {visibleList.map((d) => {
            const isOwner = Boolean(sessionUser?.id && d.buyer_id === sessionUser.id)
            const tiers = getPriceTiers(d.target_price_per_kg)
            const emoji = CATEGORY_STYLE[d.category]?.emoji || '🌾'
            const dist = getDistanceKm(
              userLoc?.lat,
              userLoc?.lon,
              d.latitude,
              d.longitude
            )
            const estValue = Math.round(
              round2(d.quantity_kg) * round2(d.target_price_per_kg)
            )
            const incomingQuotes = quotesByDemand[d.id] || []

            return (
              <article
                key={d.id}
                className="bg-white rounded-3xl border border-[#E8E3DA] p-5 shadow-xs space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-[#EFECE6] flex items-center justify-center text-2xl shrink-0">
                      {emoji}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-editorial text-lg sm:text-xl font-extrabold text-[#163020]">
                          {getLocalizedCropName(d, lang)}
                        </h3>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                            STATUS_BADGE[d.status] || 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {d.status}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#EFECE6] text-[#163020] text-[10px] font-extrabold">
                          {t[d.category] || d.category}
                        </span>
                      </div>

                      <div className="text-xs font-bold text-[#1E3A5F] flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5 text-[#D96B27]" />
                          {d.business_name || d.buyer_name}
                        </span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-1 text-[#526056]">
                          <MapPin className="w-3.5 h-3.5 text-[#D96B27]" />
                          {d.delivery_location}
                          {dist != null ? ` (${dist} km)` : ''}
                        </span>
                      </div>

                      {d.notes && (
                        <p className="text-xs text-[#526056] leading-relaxed">
                          &quot;{d.notes}&quot;
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right Metrics Pill */}
                  <div className="bg-[#FAF8F5] border border-[#E8E3DA] rounded-2xl p-3 text-right shrink-0">
                    <div className="text-[10px] font-bold uppercase text-[#526056]">
                      {L.targetBudget}
                    </div>
                    <div className="text-lg font-extrabold text-[#163020]">
                      ₹{tiers.kg}/kg{' '}
                      <span className="text-xs font-bold text-[#D96B27]">
                        (₹{tiers.man}/Man)
                      </span>
                    </div>
                    <div className="text-[11px] font-bold text-[#526056]">
                      Est. Lot: ₹{estValue}
                    </div>
                  </div>
                </div>

                {/* Metadata Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-[#E8E3DA] text-xs">
                  <div className="flex flex-wrap items-center gap-3 text-[#526056] font-semibold">
                    <span className="inline-flex items-center gap-1 text-[#163020] font-extrabold">
                      <Scale className="w-3.5 h-3.5 text-[#D96B27]" />
                      {formatWeightSmart(d.quantity_kg, lang)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#1E3A5F]" />
                      {L.neededBy}: {d.needed_by_date}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-[#163020]" />
                      {d.quality_grade}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1E3A5F] font-extrabold">
                      <Users className="w-3.5 h-3.5" />
                      {d.quotes_count || 0} {L.quotesCount}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {!isOwner && isFarmer && d.status === 'Open' && (
                      <Link
                        to="/farmer"
                        className="min-h-9 px-3.5 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        {L.farmerQuoteCta}
                      </Link>
                    )}

                    {isOwner && d.status === 'Open' && (
                      <button
                        type="button"
                        disabled={closingDemandId === d.id}
                        onClick={() => handleCloseDemand(d.id)}
                        className="min-h-9 px-3 rounded-xl bg-[#EFECE6] hover:bg-rose-100 hover:text-rose-800 text-[#526056] text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        {L.closeDemand}
                      </button>
                    )}
                  </div>
                </div>

                {/* Owner-Only Sealed Quote Comparison Table */}
                {isOwner && (
                  <div className="pt-3 border-t border-[#E8E3DA] space-y-2.5">
                    <div className="text-xs font-extrabold uppercase tracking-wide text-[#1E3A5F]">
                      {L.incomingQuotes} ({incomingQuotes.length})
                    </div>

                    {incomingQuotes.length === 0 ? (
                      <p className="text-xs text-[#526056] p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA]">
                        {L.noQuotesYet}
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {incomingQuotes.map((q) => {
                          const qTiers = getPriceTiers(q.quoted_price_per_kg)
                          const qDist = getDistanceKm(
                            d.latitude ?? userLoc?.lat,
                            d.longitude ?? userLoc?.lon,
                            q.latitude,
                            q.longitude
                          )
                          const qTotal = Math.round(
                            round2(d.quantity_kg) * round2(q.quoted_price_per_kg)
                          )
                          const isAccepted = q.status === 'Accepted'
                          const isPending = q.status === 'Pending'
                          const busy = busyQuoteId === q.id
                          const farmUrl = `/farm/${q.farm_code || encodeURIComponent(q.farmer_name)}`

                          return (
                            <div
                              key={q.id}
                              className={`p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
                                isAccepted
                                  ? 'bg-emerald-50/80 border-emerald-300'
                                  : 'bg-[#FAF8F5] border-[#E8E3DA]'
                              }`}
                            >
                              <div className="space-y-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-extrabold text-sm text-[#163020]">
                                    {q.farmer_name}
                                  </span>
                                  {q.farm_code && (
                                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-white border border-[#E8E3DA] text-[10px] font-extrabold text-[#163020]">
                                      <BadgeCheck className="w-3 h-3 text-[#D96B27]" />
                                      {q.farm_code}
                                    </span>
                                  )}
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                      isAccepted
                                        ? 'bg-emerald-700 text-white'
                                        : isPending
                                        ? 'bg-amber-100 text-amber-900'
                                        : 'bg-slate-200 text-slate-700'
                                    }`}
                                  >
                                    {q.status}
                                  </span>
                                </div>

                                <div className="text-xs font-extrabold text-[#1E3A5F]">
                                  ₹{qTiers.kg}/kg • ₹{qTiers.man}/Man • ₹
                                  {qTiers.quintal}/Qtl{' '}
                                  <span className="text-[#D96B27]">
                                    (Lot Total: ₹{qTotal})
                                  </span>
                                </div>

                                <div className="text-[11px] text-[#526056] font-semibold">
                                  {[q.village, q.district]
                                    .filter(Boolean)
                                    .join(', ')}
                                  {qDist != null ? ` • ${qDist} km away` : ''} •
                                  Can supply:{' '}
                                  <strong className="text-[#163020]">
                                    {formatWeightSmart(q.available_kg, lang)}
                                  </strong>
                                </div>

                                {q.note && (
                                  <p className="text-xs text-[#526056] italic">
                                    &quot;{q.note}&quot;
                                  </p>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5">
                                <Link
                                  to={farmUrl}
                                  className="min-h-9 px-2.5 rounded-xl bg-white border border-[#D8D2C5] text-[#163020] text-xs font-bold inline-flex items-center gap-1"
                                >
                                  <Store className="w-3.5 h-3.5 text-[#D96B27]" />
                                  {L.viewFarm}
                                </Link>

                                {q.crop_id && (
                                  <Link
                                    to={`/passport/${q.crop_id}`}
                                    className="min-h-9 px-2.5 rounded-xl bg-[#163020] text-[#FAF8F5] text-xs font-bold inline-flex items-center gap-1"
                                  >
                                    <QrCode className="w-3.5 h-3.5 text-[#D96B27]" />
                                    {L.viewPassport}
                                  </Link>
                                )}

                                {isPending && d.status === 'Open' && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => handleAcceptQuote(q)}
                                      className="min-h-9 px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                    >
                                      {busy ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      ) : (
                                        <Check className="w-3.5 h-3.5" />
                                      )}
                                      {L.acceptQuote}
                                    </button>
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => handleDeclineQuote(q)}
                                      className="min-h-9 px-2.5 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                    >
                                      <Ban className="w-3.5 h-3.5" />
                                      {L.declineQuote}
                                    </button>
                                  </>
                                )}

                                {isAccepted && q.farmer_phone && (
                                  <a
                                    href={`https://wa.me/91${cleanPhone(q.farmer_phone)}?text=${encodeURIComponent(
                                      `Namaste ${q.farmer_name}! I accepted your Agro Setu quote for ${d.crop_name} (${formatWeightSmart(d.quantity_kg, 'en')} @ ₹${qTiers.man}/Man). Let's coordinate dispatch to ${d.delivery_location}.`
                                    )}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="min-h-9 px-3.5 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white text-xs font-bold inline-flex items-center gap-1.5"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                    {L.whatsappWinner}
                                  </a>
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}