import { getFairShareSplit } from '../utils/freshness'
import { ShieldCheck, Sprout, TrendingDown } from 'lucide-react'

const COPY = {
  en: {
    eyebrow: 'Fair-Share Price Split',
    headline: 'goes directly to',
    agroSetuLabel: 'Agro Setu Direct',
    farmerTag: 'Farmer',
    platformTag: 'Platform',
    middlemenTag: '0% Middlemen',
    traditionalLabel: 'Traditional Mandi & Shop Chain',
    traditionalFarmer: 'Farmer (~38%)',
    traditionalMiddlemen: 'Middlemen, Brokers & Retail (~62%)',
    savingsPrefix: 'You save',
    savingsSuffix: 'vs. retail shops',
    directBadge: '100% Direct Farm-Gate Rate',
  },
  gu: {
    eyebrow: 'પારદર્શક ભાવ વહેંચણી',
    headline: 'સીધા ખેડૂતને મળે છે:',
    agroSetuLabel: 'એગ્રો સેતુ સીધો વેપાર',
    farmerTag: 'ખેડૂત',
    platformTag: 'પ્લેટફોર્મ',
    middlemenTag: '૦% વચેટિયા',
    traditionalLabel: 'પરંપરાગત બજાર અને દુકાન સાંકળ',
    traditionalFarmer: 'ખેડૂત (~૩૮%)',
    traditionalMiddlemen: 'વચેટિયા, દલાલ અને દુકાન (~૬૨%)',
    savingsPrefix: 'તમારી બચત:',
    savingsSuffix: 'બજાર ભાવ કરતા',
    directBadge: '૧૦૦% સીધો ખેતર ભાવ',
  },
  hi: {
    eyebrow: 'पारदर्शी मूल्य विभाजन',
    headline: 'सीधे किसान को मिलता है:',
    agroSetuLabel: 'एग्रो सेतु सीधा व्यापार',
    farmerTag: 'किसान',
    platformTag: 'प्लेटफ़ॉर्म',
    middlemenTag: '0% बिचौलिए',
    traditionalLabel: 'पारंपरिक मंडी और दुकान श्रृंखला',
    traditionalFarmer: 'किसान (~38%)',
    traditionalMiddlemen: 'बिचौलिए, दलाल और खुदरा (~62%)',
    savingsPrefix: 'आपकी बचत:',
    savingsSuffix: 'बाज़ार दुकान से',
    directBadge: '100% सीधा खेत मूल्य',
  },
}

export default function FairShareBar({
  farmerName,
  unitPricePerKg,
  retailPricePerKg,
  qtyKg = 1,
  lang = 'en',
  dropFreeDelivery = false,
}) {
  const L = COPY[lang] || COPY.en
  const split = getFairShareSplit({
    unitPricePerKg,
    retailPricePerKg,
    qtyKg,
    dropFreeDelivery,
  })

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA] space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[#163020]">
          <ShieldCheck className="w-4 h-4 text-[#D96B27]" />
          {L.eyebrow}
        </span>

        {split.hasMarketComparison && split.buyerSavings > 0 ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#D96B27]/15 text-[#D96B27] text-[11px] font-extrabold">
            <TrendingDown className="w-3.5 h-3.5" />
            {L.savingsPrefix} ₹{split.buyerSavings} ({split.buyerSavingsPct}%){' '}
            {L.savingsSuffix}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[11px] font-extrabold">
            <Sprout className="w-3.5 h-3.5" />
            {L.directBadge}
          </span>
        )}
      </div>

      {/* Big Clear Farmer Payout Line */}
      <div className="text-sm font-bold text-[#163020]">
        <span className="text-lg font-extrabold text-[#163020]">
          ₹{split.farmerAmount} ({split.farmerProducePct}%)
        </span>{' '}
        <span className="text-[#526056] font-semibold">{L.headline}</span>{' '}
        <span className="underline decoration-[#D96B27] underline-offset-2">
          {farmerName}
        </span>
      </div>

      {/* Bar 1: Agro Setu Direct Split */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px] font-bold">
          <span className="text-[#163020]">{L.agroSetuLabel}</span>
          <span className="text-emerald-800">{L.middlemenTag}</span>
        </div>
        <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-[#E8E3DA]">
          <div
            style={{ width: `${split.farmerProducePct}%` }}
            className="bg-[#163020] h-full transition-all duration-300"
            title={`${L.farmerTag}: ₹${split.farmerAmount}`}
          />
          <div
            style={{ width: `${split.platformProducePct}%` }}
            className="bg-[#D96B27] h-full transition-all duration-300"
            title={`${L.platformTag}: ₹${split.platformFee}`}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] text-[#526056] font-semibold">
          <span>
            {L.farmerTag}: <strong className="text-[#163020]">₹{split.farmerAmount}</strong>
          </span>
          <span>
            {L.platformTag} (5%): <strong className="text-[#D96B27]">₹{split.platformFee}</strong>
          </span>
        </div>
      </div>

      {/* Bar 2: Traditional Middlemen Comparison */}
      <div className="space-y-1 pt-1">
        <div className="text-[11px] font-semibold text-[#526056]">
          {L.traditionalLabel}
        </div>
        <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-[#E8E3DA]">
          <div
            style={{ width: `${split.traditionalFarmerPct}%` }}
            className="bg-[#526056]/55 h-full"
          />
          <div
            style={{ width: `${split.traditionalMiddlemenPct}%` }}
            className="bg-rose-300/80 h-full"
          />
        </div>
        <div className="flex items-center justify-between text-[10px] text-[#526056]">
          <span>{L.traditionalFarmer}</span>
          <span>{L.traditionalMiddlemen}</span>
        </div>
      </div>
    </div>
  )
}