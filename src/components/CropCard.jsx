import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { getLocalizedCropName } from '../translations'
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
} from 'lucide-react'

const CATEGORY_STYLE = {
  Spices: { bg: 'from-amber-100 to-orange-100', emoji: '🌿' },
  Grains: { bg: 'from-yellow-100 to-amber-100', emoji: '🌾' },
  Fruits: { bg: 'from-rose-100 to-emerald-100', emoji: '🍎' },
  Vegetables: { bg: 'from-emerald-100 to-lime-100', emoji: '🥦' },
}

export default function CropCard({ crop }) {
  const { lang, t, addToCart, reviews } = useApp()

  const price = Number(crop.price_per_kg)
  const retail = Number(crop.retail_price_per_kg)
  const savingsPct =
    retail > price ? Math.round(((retail - price) / retail) * 100) : 0
  const style = CATEGORY_STYLE[crop.category] || {
    bg: 'from-emerald-100 to-green-100',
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

  const shareUrl = `${window.location.origin}/crop/${crop.id}`
  const whatsappShare = `https://wa.me/?text=${encodeURIComponent(
    `Fresh ${crop.crop_name} directly from ${crop.farmer_name}'s farm in ${crop.village} at ₹${price}/kg on Agro Setu! Order here: ${shareUrl}`
  )}`

  return (
    <div className="bg-white rounded-2xl border border-emerald-100 shadow-xs hover:shadow-md transition overflow-hidden flex flex-col">
      {/* Clickable Top Visual Banner */}
      <Link
        to={`/crop/${crop.id}`}
        className={`relative h-44 bg-gradient-to-br ${style.bg} flex items-center justify-center overflow-hidden group`}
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

        <span className="absolute top-3 left-3 bg-white/95 text-emerald-800 text-xs font-semibold px-2.5 py-1 rounded-full shadow-xs">
          {t[crop.category] || crop.category}
        </span>

        {crop.distanceKm != null && (
          <span className="absolute top-3 right-3 bg-emerald-700 text-white text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-xs">
            <MapPin className="w-3 h-3" />
            {crop.distanceKm} {t.kmAway}
          </span>
        )}

        {savingsPct > 0 && (
          <span className="absolute bottom-3 left-3 bg-amber-500 text-white text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
            <TrendingDown className="w-3 h-3" />
            {t.save} {savingsPct}%
          </span>
        )}

        {avgRating && (
          <span className="absolute bottom-3 right-3 bg-slate-900/85 text-amber-300 text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1">
            <Star className="w-3 h-3 fill-amber-300" />
            {avgRating} ({cropReviews.length})
          </span>
        )}
      </Link>

      {/* Card Body */}
      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/crop/${crop.id}`}
            className="text-lg font-bold text-slate-900 hover:text-emerald-700 leading-snug"
          >
            {getLocalizedCropName(crop, lang)}
          </Link>
          <a
            href={whatsappShare}
            target="_blank"
            rel="noreferrer"
            title="Share on WhatsApp"
            className="p-1.5 rounded-lg text-slate-400 hover:text-green-600 hover:bg-green-50 shrink-0"
          >
            <Share2 className="w-4 h-4" />
          </a>
        </div>

        <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] font-semibold">
          <span className="text-emerald-700 flex items-center gap-1">
            <Award className="w-3.5 h-3.5" />
            {crop.quality_grade}
          </span>
          {crop.farming_method && (
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 flex items-center gap-1">
              <Leaf className="w-3 h-3" />
              {crop.farming_method}
            </span>
          )}
        </div>

        <p className="text-xs text-slate-600 mt-2 line-clamp-2">
          {crop.description}
        </p>

        {/* Farm Info */}
        <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-1">
          <Link
            to={`/farm/${encodeURIComponent(crop.farmer_name)}`}
            className="flex items-center gap-1.5 hover:text-emerald-700"
          >
            <User className="w-3.5 h-3.5 text-emerald-600" />
            <span className="font-semibold text-slate-800 underline-offset-2 hover:underline">
              {crop.farmer_name}
            </span>
          </Link>
          <div className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-emerald-600" />
            <span>
              {crop.village}, {crop.taluka}, {crop.district}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Package className="w-3.5 h-3.5 text-emerald-600" />
            <span>
              {t.stock}: <strong>{crop.stock_kg} kg</strong>
            </span>
          </div>
        </div>

        {/* Price & Add to Cart */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-end justify-between gap-2">
          <div>
            <div className="text-[11px] text-slate-500">{t.directPrice}</div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold text-emerald-700">
                ₹{price}
              </span>
              <span className="text-xs text-slate-500">/kg</span>
              {retail > price && (
                <span className="text-xs text-slate-400 line-through">
                  ₹{retail}
                </span>
              )}
            </div>
          </div>

          <button
            disabled={outOfStock}
            onClick={() => addToCart(crop, Number(crop.min_order_kg || 1))}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              outOfStock
                ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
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