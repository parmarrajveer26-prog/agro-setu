import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { getLocalizedCropName } from '../translations'
import {
  formatNum,
  formatWeightSmart,
  getPriceTiers,
  round2,
} from '../utils/units'
import {
  MapPin,
  TrendingDown,
  Award,
  User,
  Package,
  ShoppingCart,
  Share2,
  Star,
  Leaf,
  BadgeCheck,
} from 'lucide-react'

const CATEGORY_STYLE = {
  Spices: { bg: 'from-[#F5E6D3] to-[#EFECE6]', emoji: '🌿' },
  Grains: { bg: 'from-[#F4ECD8] to-[#EFECE6]', emoji: '🌾' },
  Fruits: { bg: 'from-[#F6E2D9] to-[#EFECE6]', emoji: '🍎' },
  Vegetables: { bg: 'from-[#E2ECE5] to-[#EFECE6]', emoji: '🥦' },
  Dairy: { bg: 'from-[#F2EFE9] to-[#E8E3DA]', emoji: '🥛' },
}

export default function CropCard({ crop }) {
  const { lang, t, addToCart, reviews } = useApp()

  const price = round2(crop.price_per_kg)
  const retail = round2(crop.retail_price_per_kg)
  const tiers = getPriceTiers(price)
  const savingsPct =
    retail > price ? Math.round(((retail - price) / retail) * 100) : 0
  const style = CATEGORY_STYLE[crop.category] || {
    bg: 'from-[#E6ECE8] to-[#EFECE6]',
    emoji: '🌱',
  }
  const outOfStock = Number(crop.stock_kg) <= 0

  const cropReviews = reviews.filter((r) => r.crop_id === crop.id)
  const avgRating =
    cropReviews.length > 0
      ? (
          cropReviews.reduce((s, r) => s + Number(r.rating), 0) /
          cropReviews.length
        ).toFixed(1)
      : null

  const farmUrl = `/farm/${crop.farm_code || encodeURIComponent(crop.farmer_name)}`
  const shareUrl = `${window.location.origin}/crop/${crop.id}`
  const whatsappShare = `https://wa.me/?text=${encodeURIComponent(
    `Fresh ${crop.crop_name} directly from ${crop.farmer_name}'s farm in ${crop.village} at ₹${tiers.kg}/kg (₹${tiers.man}/Man) on Agro Setu! Order here: ${shareUrl}`
  )}`

  return (
    <div className="bg-white rounded-3xl border border-[#E8E3DA] shadow-xs hover:shadow-md hover:border-[#D8D2C5] transition overflow-hidden flex flex-col">
      {/* Clickable Top Visual Banner */}
      <Link
        to={`/crop/${crop.id}`}
        className={`relative h-48 bg-gradient-to-br ${style.bg} flex items-center justify-center overflow-hidden group`}
      >
        {crop.image_url ? (
          <img
            src={crop.image_url}
            alt={crop.crop_name}
            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
          />
        ) : (
          <span className="text-6xl select-none">{style.emoji}</span>
        )}

        <span className="absolute top-3 left-3 bg-[#FAF8F5]/95 text-[#163020] text-[11px] font-bold px-2.5 py-1 rounded-full border border-[#E8E3DA] shadow-xs">
          {t[crop.category] || crop.category}
        </span>

        {crop.distanceKm != null && (
          <span className="absolute top-3 right-3 bg-[#163020] text-[#FAF8F5] text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-xs">
            <MapPin className="w-3 h-3 text-[#D96B27]" />
            {crop.distanceKm} {t.kmAway}
          </span>
        )}

        {savingsPct > 0 && (
          <span className="absolute bottom-3 left-3 bg-[#D96B27] text-white text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-xs">
            <TrendingDown className="w-3 h-3" />
            {t.save} {savingsPct}%
          </span>
        )}

        {avgRating && (
          <span className="absolute bottom-3 right-3 bg-[#163020]/90 text-[#FAF8F5] text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
            <Star className="w-3 h-3 text-[#D96B27] fill-[#D96B27]" />
            {avgRating} ({cropReviews.length})
          </span>
        )}
      </Link>

      {/* Card Body */}
      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/crop/${crop.id}`}
            className="font-editorial text-xl font-bold text-[#163020] hover:text-[#D96B27] transition leading-snug"
          >
            {getLocalizedCropName(crop, lang)}
          </Link>
          <a
            href={whatsappShare}
            target="_blank"
            rel="noreferrer"
            title="Share on WhatsApp"
            className="p-2 rounded-xl text-[#526056] hover:text-[#163020] hover:bg-[#EFECE6] shrink-0 transition"
          >
            <Share2 className="w-4 h-4" />
          </a>
        </div>

        <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px] font-bold">
          <span className="text-[#163020] flex items-center gap-1">
            <Award className="w-3.5 h-3.5 text-[#D96B27]" />
            {crop.quality_grade}
          </span>
          {crop.farming_method && (
            <span className="px-2.5 py-0.5 rounded-full bg-[#EFECE6] text-[#163020] flex items-center gap-1">
              <Leaf className="w-3 h-3 text-[#163020]" />
              {crop.farming_method}
            </span>
          )}
        </div>

        {crop.description && (
          <p className="text-xs text-[#526056] mt-2.5 line-clamp-2 leading-relaxed">
            {crop.description}
          </p>
        )}

        {/* Farm Info with Permanent Farm ID */}
        <div className="mt-3.5 pt-3.5 border-t border-[#E8E3DA] text-xs text-[#526056] space-y-1.5">
          <Link
            to={farmUrl}
            className="flex items-center justify-between gap-2 hover:text-[#163020] group"
          >
            <span className="flex items-center gap-1.5 min-w-0">
              <User className="w-3.5 h-3.5 text-[#D96B27] shrink-0" />
              <span className="font-bold text-[#163020] underline-offset-2 group-hover:underline truncate">
                {crop.farmer_name}
              </span>
            </span>
            {crop.farm_code && (
              <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EFECE6] text-[#163020] text-[10px] font-extrabold">
                <BadgeCheck className="w-3 h-3 text-[#D96B27]" />
                {crop.farm_code}
              </span>
            )}
          </Link>
          <div className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#526056] shrink-0" />
            <span className="truncate">
              {crop.village}, {crop.taluka}, {crop.district}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Package className="w-3.5 h-3.5 text-[#526056] shrink-0" />
            <span className="truncate">
              {t.stock}:{' '}
              <strong className="text-[#163020]">
                {formatWeightSmart(crop.stock_kg)}
              </strong>
            </span>
          </div>
        </div>

        {/* Price & Add to Cart */}
        <div className="mt-auto pt-4 mt-4 border-t border-[#E8E3DA] flex items-end justify-between gap-2">
          <div>
            <div className="text-[11px] font-semibold text-[#526056]">
              {t.directPrice}
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold text-[#163020]">
                ₹{tiers.kg}
              </span>
              <span className="text-xs text-[#526056]">/kg</span>
              {retail > price && (
                <span className="text-xs text-slate-400 line-through">
                  ₹{formatNum(retail)}
                </span>
              )}
            </div>
            <div className="text-[10px] font-bold text-[#526056] mt-0.5">
              ₹{tiers.man}/Man • ₹{tiers.quintal}/Qtl
            </div>
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addToCart(crop, Number(crop.min_order_kg || 1))}
            className={`min-h-11 px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shrink-0 ${
              outOfStock
                ? 'bg-[#EFECE6] text-[#526056] cursor-not-allowed'
                : 'bg-[#D96B27] hover:bg-[#c25d1f] text-white shadow-xs'
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            {outOfStock ? t.outOfStock : 'Add to Basket'}
          </button>
        </div>
      </div>
    </div>
  )
}