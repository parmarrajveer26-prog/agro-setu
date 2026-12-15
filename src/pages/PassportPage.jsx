import { useMemo, useRef } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { useApp } from '../context/AppContext'
import { getLocalizedCropName } from '../translations'
import { CATEGORY_STYLE } from '../utils/cropCatalog'
import {
  formatNum,
  formatWeightSmart,
  getPriceTiers,
  round2,
} from '../utils/units'
import {
  getBatchCode,
  getDropProgress,
  getFreshnessInfo,
} from '../utils/freshness'
import FairShareBar from '../components/FairShareBar'
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  CheckCircle,
  Clock,
  ExternalLink,
  Leaf,
  MapPin,
  Package,
  Printer,
  QrCode,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Store,
} from 'lucide-react'

const COPY = {
  en: {
    back: 'Back',
    printSticker: 'Print Crate QR Sticker',
    shareWa: 'Share Passport',
    eyebrow: 'Digital Harvest Passport',
    verified: 'Admin Verified Origin',
    pending: 'Awaiting Verification',
    batchLabel: 'Batch ID',
    scanHint: 'Scan to verify farm origin & fair price',
    originTitle: 'Verified Farm Origin Proof',
    farmLabel: 'Verified Farm',
    locationLabel: 'Field Location',
    methodLabel: 'Farming Method',
    harvestDateLabel: 'Harvest / Batch Date',
    stockLabel: 'Current Lot Stock',
    gpsLabel: 'GPS Field Pin',
    openMap: 'Open on Map',
    auditTitle: 'Quality & Verification Stamp',
    auditEmpty: 'Verified directly through Agro Setu farm onboarding.',
    buyBtn: 'Order Direct From This Farm',
    farmBtn: 'Visit Farm Storefront',
    loading: 'Loading Digital Harvest Passport...',
    notFound: 'Harvest Passport not found or listing was removed.',
    backMarket: 'Explore Near Farms',
  },
  gu: {
    back: 'પાછા જાઓ',
    printSticker: 'ક્રેટ QR સ્ટીકર પ્રિન્ટ કરો',
    shareWa: 'પાસપોર્ટ શેર કરો',
    eyebrow: 'ડિજિટલ હાર્વેસ્ટ પાસપોર્ટ',
    verified: 'એડમિન દ્વારા ચકાસાયેલ',
    pending: 'ચકાસણી બાકી',
    batchLabel: 'બેચ ID',
    scanHint: 'ખેતરની ઓળખ અને સાચો ભાવ જોવા સ્કેન કરો',
    originTitle: 'ચકાસાયેલ ખેતરની સાબિતી',
    farmLabel: 'ચકાસાયેલ ખેતર',
    locationLabel: 'ખેતરનું સ્થળ',
    methodLabel: 'ખેતીની પદ્ધતિ',
    harvestDateLabel: 'લણણી / બેચ તારીખ',
    stockLabel: 'હાલનો જથ્થો',
    gpsLabel: 'ખેતરનું GPS લોકેશન',
    openMap: 'મેપ પર જુઓ',
    auditTitle: 'ગુણવત્તા ચકાસણી મોહર',
    auditEmpty: 'એગ્રો સેતુ દ્વારા સીધું ચકાસાયેલ ખેતર ઉત્પાદન.',
    buyBtn: 'આ ખેતરમાંથી સીધો ઓર્ડર કરો',
    farmBtn: 'ખેતરનું પેજ જુઓ',
    loading: 'હાર્વેસ્ટ પાસપોર્ટ લોડ થઈ રહ્યો છે...',
    notFound: 'આ હાર્વેસ્ટ પાસપોર્ટ મળ્યો નથી.',
    backMarket: 'નજીકના ખેતરો જુઓ',
  },
  hi: {
    back: 'वापस जाएं',
    printSticker: 'क्रेट QR स्टिकर प्रिंट करें',
    shareWa: 'पासपोर्ट शेयर करें',
    eyebrow: 'डिजिटल हार्वेस्ट पासपोर्ट',
    verified: 'एडमिन द्वारा सत्यापित',
    pending: 'सत्यापन लंबित',
    batchLabel: 'बैच ID',
    scanHint: 'खेत की पहचान और सही मूल्य देखने के लिए स्कैन करें',
    originTitle: 'सत्यापित खेत मूल प्रमाण',
    farmLabel: 'सत्यापित फार्म',
    locationLabel: 'खेत का स्थान',
    methodLabel: 'खेती का तरीका',
    harvestDateLabel: 'कटाई / बैच तारीख',
    stockLabel: 'उपलब्ध लॉट स्टॉक',
    gpsLabel: 'GPS खेत लोकेशन',
    openMap: 'मैप पर देखें',
    auditTitle: 'गुणवत्ता एवं सत्यापन मुहर',
    auditEmpty: 'एग्रो सेतु द्वारा सीधे सत्यापित खेत उत्पाद।',
    buyBtn: 'इस खेत से सीधे ऑर्डर करें',
    farmBtn: 'फार्म पेज देखें',
    loading: 'डिजिटल हार्वेस्ट पासपोर्ट लोड हो रहा है...',
    notFound: 'यह हार्वेस्ट पासपोर्ट नहीं मिला।',
    backMarket: 'नज़दीकी खेत देखें',
  },
}

export default function PassportPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { crops, qualityLogs, lang, t, dataLoading, notify } = useApp()
  const qrWrapRef = useRef(null)
  const L = COPY[lang] || COPY.en

  const crop = useMemo(() => crops.find((c) => c.id === id), [crops, id])

  const latestAudit = useMemo(() => {
    if (!crop) return null
    return qualityLogs.find((log) => log.crop_id === crop.id) || null
  }, [qualityLogs, crop])

  if (dataLoading && !crop) {
    return (
      <div className="bg-white rounded-3xl border border-[#E8E3DA] p-12 text-center text-sm font-semibold text-[#526056]">
        {L.loading}
      </div>
    )
  }

  if (!crop) {
    return (
      <div className="bg-white rounded-3xl border border-[#E8E3DA] p-10 text-center space-y-3">
        <p className="text-sm font-semibold text-[#526056]">{L.notFound}</p>
        <Link
          to="/market"
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#163020] text-white text-xs font-bold"
        >
          {L.backMarket}
        </Link>
      </div>
    )
  }

  const passportUrl = `${window.location.origin}/passport/${crop.id}`
  const farmUrl = `/farm/${crop.farm_code || encodeURIComponent(crop.farmer_name)}`
  const batchCode = getBatchCode(crop)
  const freshness = getFreshnessInfo(crop, lang)
  const drop = getDropProgress(crop)
  const tiers = getPriceTiers(crop.price_per_kg)
  const emoji = CATEGORY_STYLE[crop.category]?.emoji || '🌱'
  const isApproved = crop.approval_status === 'Approved'
  const sampleQtyKg = crop.preferred_unit === 'man' ? 20 : 1
  const hasGps = crop.latitude != null && crop.longitude != null

  const whatsappText = `Verified Agro Setu Harvest Passport\nCrop: ${crop.crop_name}\nFarm: ${crop.farmer_name}${crop.farm_code ? ` (${crop.farm_code})` : ''}\nBatch: ${batchCode}\nDirect Rate: ₹${tiers.kg}/kg (₹${tiers.man}/Man)\nVerify Origin: ${passportUrl}`

  const handlePrintCrateSticker = () => {
    const svgHtml = qrWrapRef.current?.querySelector('svg')?.outerHTML || ''
    const win = window.open('', '_blank', 'width=760,height=640')
    if (!win) {
      notify('Please allow popups to print the crate QR sticker.', 'error')
      return
    }

    const locationLine = [crop.village, crop.taluka, crop.district]
      .filter(Boolean)
      .join(', ')

    const stickerMarkup = `
      <div class="sticker">
        <div class="left">
          <div class="brand">AGRO SETU • DIRECT FARM ORIGIN</div>
          <div class="crop">${crop.crop_name}</div>
          <div class="local">${[crop.crop_name_gu, crop.crop_name_hi]
            .filter((n) => n && n !== crop.crop_name)
            .join(' • ')}</div>
          <div class="meta"><strong>Farm:</strong> ${crop.farmer_name} ${
      crop.farm_code ? `(${crop.farm_code})` : ''
    }</div>
          <div class="meta"><strong>Origin:</strong> ${locationLine}</div>
          <div class="meta"><strong>Method:</strong> ${
            crop.farming_method || 'Natural'
          } • ${crop.quality_grade || 'Grade A'}</div>
          <div class="meta"><strong>Direct Rate:</strong> ₹${tiers.kg}/kg • ₹${
      tiers.man
    }/Man</div>
          <div class="batch">BATCH: ${batchCode}</div>
        </div>
        <div class="right">
          <div class="qr">${svgHtml}</div>
          <div class="scan">SCAN FOR ORIGIN</div>
        </div>
      </div>
    `

    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>Crate QR Sticker - ${batchCode}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; background: #FAF8F5; color: #163020; }
            .sheet { display: grid; gap: 18px; max-width: 680px; margin: 0 auto; }
            .sticker { background: #ffffff; border: 2px dashed #163020; border-radius: 16px; padding: 18px; display: flex; justify-content: space-between; align-items: center; gap: 16px; page-break-inside: avoid; }
            .brand { font-size: 10px; font-weight: 800; letter-spacing: 0.08em; color: #D96B27; }
            .crop { font-size: 22px; font-weight: 800; margin-top: 4px; color: #163020; }
            .local { font-size: 13px; color: #526056; margin-bottom: 8px; }
            .meta { font-size: 12px; line-height: 1.5; color: #163020; }
            .batch { margin-top: 8px; display: inline-block; background: #163020; color: #FAF8F5; padding: 4px 9px; border-radius: 999px; font-size: 10px; font-weight: 800; letter-spacing: 0.04em; }
            .right { text-align: center; flex-shrink: 0; }
            .qr { padding: 8px; border: 1px solid #E8E3DA; border-radius: 12px; background: #fff; }
            .qr svg { width: 112px; height: 112px; display: block; }
            .scan { font-size: 9px; font-weight: 800; margin-top: 6px; letter-spacing: 0.06em; color: #163020; }
            @media print { body { background: #fff; padding: 8px; } }
          </style>
        </head>
        <body>
          <div class="sheet">
            ${stickerMarkup}
            ${stickerMarkup}
          </div>
          <script>window.onload = () => window.print();</script>
        </body>
      </html>
    `)
    win.document.close()
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-24 md:pb-8">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#163020] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          {L.back}
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePrintCrateSticker}
            className="min-h-10 px-4 rounded-xl bg-[#163020] hover:bg-emerald-950 text-[#FAF8F5] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4 text-[#D96B27]" />
            {L.printSticker}
          </button>

          <a
            href={`https://wa.me/?text=${encodeURIComponent(whatsappText)}`}
            target="_blank"
            rel="noreferrer"
            className="min-h-10 px-4 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Share2 className="w-4 h-4" />
            {L.shareWa}
          </a>
        </div>
      </div>

      {/* Digital Harvest Passport Certificate */}
      <article className="bg-white rounded-3xl border border-[#E8E3DA] shadow-sm overflow-hidden">
        {/* Forest Header */}
        <div className="bg-[#163020] text-[#FAF8F5] p-5 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[11px] font-extrabold uppercase tracking-wider text-[#D96B27]">
                <QrCode className="w-3.5 h-3.5" />
                {L.eyebrow}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                  isApproved
                    ? 'bg-emerald-400/20 text-emerald-100 border border-emerald-300/30'
                    : 'bg-amber-400/20 text-amber-100 border border-amber-300/30'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                {isApproved ? L.verified : L.pending}
              </span>
            </div>

            <div>
              <h1 className="font-editorial text-2xl sm:text-4xl font-extrabold leading-tight">
                {getLocalizedCropName(crop, lang)}
              </h1>
              <p className="text-xs sm:text-sm text-[#D8E2DC] mt-1">
                {[crop.crop_name, crop.crop_name_gu, crop.crop_name_hi]
                  .filter((v, idx, arr) => v && arr.indexOf(v) === idx)
                  .join(' • ')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="px-3 py-1 rounded-full bg-white/15 text-xs font-extrabold tracking-wide">
                {L.batchLabel}: {batchCode}
              </span>
              {freshness && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#D96B27] text-white text-xs font-extrabold">
                  <Clock className="w-3.5 h-3.5" />
                  {freshness.badge}
                </span>
              )}
            </div>
          </div>

          {/* Scannable Offline SVG QR Code */}
          <div className="bg-[#FAF8F5] text-[#163020] rounded-2xl p-3.5 text-center shrink-0 self-start sm:self-center shadow-md border border-[#E8E3DA]">
            <div ref={qrWrapRef} className="bg-white p-2 rounded-xl inline-block">
              <QRCodeSVG
                value={passportUrl}
                size={118}
                bgColor="#FFFFFF"
                fgColor="#163020"
                level="M"
              />
            </div>
            <div className="text-[10px] font-extrabold tracking-wide uppercase text-[#163020] mt-2">
              {crop.farm_code || 'AGRO SETU'}
            </div>
            <div className="text-[10px] text-[#526056] max-w-32 mx-auto leading-tight mt-0.5">
              {L.scanHint}
            </div>
          </div>
        </div>

        {/* Certificate Body */}
        <div className="p-5 sm:p-8 space-y-6">
          {/* Visual + Direct Price Strip */}
          <div className="grid md:grid-cols-5 gap-5 items-center">
            <div className="md:col-span-2 h-48 sm:h-52 rounded-2xl bg-[#EFECE6] border border-[#E8E3DA] overflow-hidden flex items-center justify-center">
              {crop.image_url ? (
                <img
                  src={crop.image_url}
                  alt={crop.crop_name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-7xl">{emoji}</span>
              )}
            </div>

            <div className="md:col-span-3 space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                <span className="px-2.5 py-1 rounded-full bg-[#EFECE6] text-[#163020]">
                  {t[crop.category] || crop.category}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#FAF8F5] border border-[#E8E3DA] text-[#163020]">
                  {crop.quality_grade || 'Grade A - Farm Fresh'}
                </span>
              </div>

              {freshness && (
                <p className="text-xs font-semibold text-[#526056]">
                  {freshness.detail}
                </p>
              )}

              {crop.description && (
                <p className="text-sm text-[#163020] leading-relaxed">
                  {crop.description}
                </p>
              )}

              <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA] flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <div className="text-[11px] font-bold text-[#526056]">
                    {t.directPrice}
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-extrabold text-[#163020]">
                      ₹{tiers.kg}
                    </span>
                    <span className="text-xs text-[#526056]">/kg</span>
                    {round2(crop.retail_price_per_kg) >
                      round2(crop.price_per_kg) && (
                      <span className="text-xs text-slate-400 line-through">
                        ₹{formatNum(crop.retail_price_per_kg)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-xs font-bold text-[#526056]">
                  ₹{tiers.man}/Man • ₹{tiers.quintal}/Qtl
                </div>
              </div>
            </div>
          </div>

          {/* Fair-Share Price Transparency Bar */}
          <FairShareBar
            farmerName={crop.farmer_name}
            unitPricePerKg={crop.price_per_kg}
            retailPricePerKg={crop.retail_price_per_kg}
            qtyKg={sampleQtyKg}
            lang={lang}
            dropFreeDelivery={drop.freeDeliveryUnlocked}
          />

          {/* Verified Farm Origin Proof Grid */}
          <div className="space-y-3">
            <h2 className="font-editorial text-lg font-extrabold text-[#163020]">
              {L.originTitle}
            </h2>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA]">
                <div className="text-[#526056] font-semibold flex items-center gap-1">
                  <Store className="w-3.5 h-3.5 text-[#D96B27]" />
                  {L.farmLabel}
                </div>
                <div className="font-extrabold text-[#163020] mt-1 flex flex-wrap items-center gap-1.5">
                  <span>{crop.farmer_name}</span>
                  {crop.farm_code && (
                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#EFECE6] text-[10px]">
                      <BadgeCheck className="w-3 h-3 text-[#D96B27]" />
                      {crop.farm_code}
                    </span>
                  )}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA]">
                <div className="text-[#526056] font-semibold flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#D96B27]" />
                  {L.locationLabel}
                </div>
                <div className="font-extrabold text-[#163020] mt-1">
                  {[crop.village, crop.taluka, crop.district]
                    .filter(Boolean)
                    .join(', ')}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA]">
                <div className="text-[#526056] font-semibold flex items-center gap-1">
                  <Leaf className="w-3.5 h-3.5 text-[#163020]" />
                  {L.methodLabel}
                </div>
                <div className="font-extrabold text-[#163020] mt-1">
                  {crop.farming_method || 'Natural / Zero-Chemical'}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA]">
                <div className="text-[#526056] font-semibold flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#163020]" />
                  {L.harvestDateLabel}
                </div>
                <div className="font-extrabold text-[#163020] mt-1">
                  {crop.next_harvest_date || crop.harvest_date || 'Fresh Daily'}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA]">
                <div className="text-[#526056] font-semibold flex items-center gap-1">
                  <Package className="w-3.5 h-3.5 text-[#163020]" />
                  {L.stockLabel}
                </div>
                <div className="font-extrabold text-[#163020] mt-1">
                  {formatWeightSmart(crop.stock_kg, lang)}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA]">
                <div className="text-[#526056] font-semibold flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#163020]" />
                  {L.gpsLabel}
                </div>
                <div className="font-extrabold text-[#163020] mt-1 flex items-center justify-between gap-2">
                  <span className="truncate">
                    {hasGps
                      ? `${Number(crop.latitude).toFixed(4)}, ${Number(crop.longitude).toFixed(4)}`
                      : 'Verified Region'}
                  </span>
                  {hasGps && (
                    <a
                      href={`https://www.google.com/maps?q=${crop.latitude},${crop.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#D96B27] hover:underline inline-flex items-center gap-0.5 shrink-0"
                    >
                      {L.openMap}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Quality Audit Stamp */}
          <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-start gap-2">
              <CheckCircle className="w-4 h-4 text-[#163020] shrink-0 mt-0.5" />
              <div>
                <div className="font-extrabold text-[#163020]">
                  {L.auditTitle}
                </div>
                <div className="text-[#526056] mt-0.5">
                  {latestAudit
                    ? `${latestAudit.verification_note} • ${new Date(
                        latestAudit.verified_at
                      ).toLocaleDateString()}`
                    : L.auditEmpty}
                </div>
              </div>
            </div>
          </div>

          {/* Direct Action CTAs */}
          <div className="grid sm:grid-cols-2 gap-3 pt-1">
            <Link
              to={`/crop/${crop.id}`}
              className="min-h-12 px-5 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-xs"
            >
              <ShoppingBag className="w-4 h-4" />
              {L.buyBtn}
            </Link>

            <Link
              to={farmUrl}
              className="min-h-12 px-5 rounded-xl bg-[#163020] hover:bg-emerald-950 text-[#FAF8F5] font-extrabold text-sm flex items-center justify-center gap-2"
            >
              <Store className="w-4 h-4 text-[#D96B27]" />
              {L.farmBtn}
            </Link>
          </div>
        </div>
      </article>
    </div>
  )
}