import { useMemo, useState } from 'react'
import { useApp } from '../context/AppContext'
import { getDistanceKm, getLocalizedCropName } from '../translations'
import { Building2, MapPin, Package, MessageSquare, CheckCircle2 } from 'lucide-react'

export default function BulkTradePage() {
  const { crops, userLoc, lang, addToCart, notify } = useApp()
  const [selectedGrade, setSelectedGrade] = useState('All')
  const [offerCrop, setOfferCrop] = useState(null)
  const [offerPrice, setOfferPrice] = useState('')
  const [offerQty, setOfferQty] = useState('100')

  const bulkLots = useMemo(() => {
    return crops
      .filter((c) => c.approval_status === 'Approved' && Number(c.stock_kg) >= 20)
      .filter((c) => selectedGrade === 'All' || c.quality_grade === selectedGrade)
      .map((c) => {
        const basePrice = Number(c.price_per_kg || 0)
        const wholesalePrice = Math.max(1, Math.round(basePrice * 0.88))
        const moq = Math.max(25, Number(c.min_order_kg || 25))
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

  const handleSendOffer = (e) => {
    e.preventDefault()
    if (!offerCrop) return
    notify(
      `Bulk offer sent to ${offerCrop.farmer_name}: ${offerQty} kg @ ₹${offerPrice}/kg`
    )
    setOfferCrop(null)
    setOfferPrice('')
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
          Source verified Grade A & B harvests directly from local farms with
          automatic bulk discounts and direct lot negotiation.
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
        <div className="bg-white rounded-3xl border border-[#E8E3DA] p-10 text-center text-[#526056]">
          No wholesale lots (20+ kg) match this filter right now.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {bulkLots.map((lot) => (
            <div
              key={lot.id}
              className="bg-white rounded-3xl border border-[#E8E3DA] overflow-hidden flex flex-col justify-between shadow-xs"
            >
              <div className="p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-[#1E3A5F] text-[11px] font-extrabold">
                    {lot.quality_grade || 'Grade A'} • MOQ {lot.moq} kg
                  </span>
                  {lot.distanceKm != null && (
                    <span className="text-xs font-semibold text-[#526056] flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#1E3A5F]" />
                      {lot.distanceKm} km
                    </span>
                  )}
                </div>

                <div>
                  <h2 className="font-editorial text-xl font-bold text-[#163020]">
                    {getLocalizedCropName(lot, lang)}
                  </h2>
                  <p className="text-xs text-[#526056] mt-0.5">
                    {lot.farmer_name} • {lot.village}, {lot.taluka}
                  </p>
                </div>

                <div className="p-3 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA] flex items-baseline justify-between">
                  <div>
                    <div className="text-[11px] text-[#526056] font-semibold">
                      Wholesale Rate
                    </div>
                    <div className="text-2xl font-extrabold text-[#1E3A5F]">
                      ₹{lot.wholesalePrice}
                      <span className="text-xs font-medium text-[#526056]">/kg</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-[#526056]">Available Lot</div>
                    <div className="text-sm font-extrabold text-[#163020] flex items-center gap-1 justify-end">
                      <Package className="w-3.5 h-3.5 text-[#1E3A5F]" />
                      {lot.stock_kg} kg
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-5 pb-5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    addToCart(
                      { ...lot, price_per_kg: lot.wholesalePrice },
                      lot.moq
                    )
                  }
                  className="min-h-11 rounded-xl bg-[#1E3A5F] hover:bg-slate-900 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Buy Lot
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOfferCrop(lot)
                    setOfferPrice(String(lot.wholesalePrice))
                    setOfferQty(String(lot.moq))
                  }}
                  className="min-h-11 rounded-xl bg-white border border-[#1E3A5F] text-[#1E3A5F] hover:bg-blue-50 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  Make Offer
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Make Offer Modal */}
      {offerCrop && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSendOffer}
            className="w-full max-w-md bg-[#FAF8F5] rounded-3xl border border-[#E8E3DA] p-6 shadow-2xl space-y-4"
          >
            <h3 className="font-editorial text-xl font-bold text-[#1E3A5F]">
              Make Bulk Offer — {offerCrop.crop_name}
            </h3>
            <p className="text-xs text-[#526056]">
              Direct negotiation with <strong>{offerCrop.farmer_name}</strong> ({offerCrop.village}).
            </p>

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
                  className="w-full min-h-11 px-3 rounded-xl bg-white border border-[#D8D2C5] text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#163020] mb-1">
                  Offer Price (₹/kg)
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(e.target.value)}
                  className="w-full min-h-11 px-3 rounded-xl bg-white border border-[#D8D2C5] text-sm font-bold"
                />
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setOfferCrop(null)}
                className="flex-1 min-h-11 rounded-xl border border-[#D8D2C5] bg-white text-xs font-bold text-[#526056] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 min-h-11 rounded-xl bg-[#1E3A5F] text-white text-xs font-bold cursor-pointer"
              >
                Send Offer
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}