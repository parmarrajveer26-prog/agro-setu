import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useApp } from '../context/AppContext'
import { getLocalizedCropName } from '../translations'
import { CATEGORY_STYLE } from '../utils/cropCatalog'
import {
  formatNum,
  formatWeightSmart,
  getPriceTiers,
} from '../utils/units'
import {
  MapPin,
  ShoppingCart,
  ExternalLink,
  X,
  Store,
  BadgeCheck,
  Package,
} from 'lucide-react'

export default function FarmMap({ crops }) {
  const { userLoc, lang, t, addToCart } = useApp()
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const markersLayerRef = useRef(null)
  const [selectedCrop, setSelectedCrop] = useState(null)

  useEffect(() => {
    if (selectedCrop && !crops.some((c) => c.id === selectedCrop.id)) {
      setSelectedCrop(null)
    }
  }, [crops, selectedCrop])

  // Initialize Leaflet map + auto-resize on mobile viewport / orientation change
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = L.map(containerRef.current, {
      center: [userLoc.lat, userLoc.lon],
      zoom: 10,
      scrollWheelZoom: true,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map)

    markersLayerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map

    const refreshSize = () => {
      if (mapRef.current) {
        mapRef.current.invalidateSize({ animate: false })
      }
    }

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(refreshSize)
        : null
    if (observer && containerRef.current) {
      observer.observe(containerRef.current)
    }
    window.addEventListener('resize', refreshSize)
    const timer = setTimeout(refreshSize, 200)

    return () => {
      clearTimeout(timer)
      window.removeEventListener('resize', refreshSize)
      observer?.disconnect()
      map.remove()
      mapRef.current = null
      markersLayerRef.current = null
    }
  }, [])

  // Update User Pin & Farm Pins
  useEffect(() => {
    const map = mapRef.current
    const layer = markersLayerRef.current
    if (!map || !layer) return

    layer.clearLayers()

    const userIcon = L.divIcon({
      className: 'agrosetu-user-pin',
      html: `<div style="width:18px;height:18px;background:#D96B27;border:3px solid #FAF8F5;border-radius:9999px;box-shadow:0 2px 10px rgba(22,48,32,0.45);"></div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    })

    L.marker([userLoc.lat, userLoc.lon], { icon: userIcon })
      .bindTooltip(`You: ${userLoc.label}`, { direction: 'top', offset: [0, -8] })
      .addTo(layer)

    const points = [[userLoc.lat, userLoc.lon]]

    crops.forEach((crop) => {
      if (crop.latitude == null || crop.longitude == null) return
      const lat = Number(crop.latitude)
      const lon = Number(crop.longitude)
      if (Number.isNaN(lat) || Number.isNaN(lon)) return

      points.push([lat, lon])
      const emoji = CATEGORY_STYLE[crop.category]?.emoji || '🌱'
      const isSelected = selectedCrop?.id === crop.id
      const bg = isSelected ? '#D96B27' : '#163020'

      const farmIcon = L.divIcon({
        className: 'agrosetu-farm-pin',
        html: `<div style="background:${bg};color:#FAF8F5;font-weight:800;font-size:11px;padding:4px 10px;border-radius:9999px;border:2px solid #FAF8F5;box-shadow:0 3px 10px rgba(22,48,32,0.32);white-space:nowrap;display:inline-flex;align-items:center;gap:4px;">${emoji} ₹${formatNum(crop.price_per_kg)}</div>`,
        iconSize: [74, 28],
        iconAnchor: [37, 14],
      })

      const marker = L.marker([lat, lon], { icon: farmIcon }).addTo(layer)
      marker.bindTooltip(
        `${getLocalizedCropName(crop, lang)} • ${crop.farmer_name}${crop.farm_code ? ` (${crop.farm_code})` : ''}`,
        { direction: 'top', offset: [0, -12] }
      )
      marker.on('click', () => {
        setSelectedCrop(crop)
      })
    })

    if (points.length > 1) {
      map.fitBounds(points, { padding: [40, 40], maxZoom: 12 })
    } else {
      map.setView([userLoc.lat, userLoc.lon], 10)
    }
  }, [crops, userLoc, lang, selectedCrop?.id])

  const selectedTiers = selectedCrop
    ? getPriceTiers(selectedCrop.price_per_kg)
    : null
  const selectedFarmUrl = selectedCrop
    ? `/farm/${selectedCrop.farm_code || encodeURIComponent(selectedCrop.farmer_name)}`
    : '#'
  const selectedEmoji = selectedCrop
    ? CATEGORY_STYLE[selectedCrop.category]?.emoji || '🌱'
    : '🌱'

  return (
    <div className="relative bg-white rounded-3xl border border-[#E8E3DA] overflow-hidden shadow-xs">
      {/* Dynamic Viewport Map Canvas */}
      <div
        ref={containerRef}
        className="w-full h-[56dvh] min-h-[340px] max-h-[520px] sm:h-[480px] z-10"
      />

      {/* Compact Map Legend */}
      <div className="absolute top-2.5 right-2.5 z-20 bg-[#FAF8F5]/95 backdrop-blur px-2.5 py-1.5 rounded-xl shadow-sm text-[10px] sm:text-[11px] font-bold text-[#163020] flex items-center gap-2.5 border border-[#E8E3DA]">
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-[#D96B27] inline-block" />
          You
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-[#163020] inline-block" />
          Farms ({crops.length})
        </span>
      </div>

      {/* Responsive Mobile Bottom Card / Desktop Corner Card */}
      {selectedCrop && (
        <div className="absolute bottom-2.5 left-2.5 right-2.5 sm:left-auto sm:right-4 sm:bottom-4 sm:w-96 z-20 bg-[#FAF8F5] rounded-2xl shadow-2xl border border-[#E8E3DA] p-3.5 sm:p-4 space-y-3">
          <button
            type="button"
            onClick={() => setSelectedCrop(null)}
            className="absolute top-2.5 right-2.5 p-1.5 rounded-lg text-[#526056] hover:bg-[#EFECE6] hover:text-[#163020] cursor-pointer"
            aria-label="Close map preview"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-start gap-3 pr-7">
            {selectedCrop.image_url ? (
              <img
                src={selectedCrop.image_url}
                alt={selectedCrop.crop_name}
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border border-[#E8E3DA] shrink-0"
              />
            ) : (
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#EFECE6] border border-[#E8E3DA] flex items-center justify-center text-2xl sm:text-3xl shrink-0">
                {selectedEmoji}
              </div>
            )}

            <div className="min-w-0 space-y-0.5">
              <div className="font-editorial font-extrabold text-sm sm:text-base text-[#163020] truncate">
                {getLocalizedCropName(selectedCrop, lang)}
              </div>

              <Link
                to={selectedFarmUrl}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#163020] hover:text-[#D96B27] max-w-full"
              >
                <span className="truncate underline underline-offset-2">
                  {selectedCrop.farmer_name}
                </span>
                {selectedCrop.farm_code && (
                  <span className="shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#EFECE6] text-[#163020] text-[10px] font-extrabold no-underline">
                    <BadgeCheck className="w-3 h-3 text-[#D96B27]" />
                    {selectedCrop.farm_code}
                  </span>
                )}
              </Link>

              <div className="text-[11px] text-[#526056] font-semibold flex items-center gap-1">
                <MapPin className="w-3 h-3 text-[#D96B27] shrink-0" />
                <span className="truncate">
                  {selectedCrop.village}
                  {selectedCrop.distanceKm != null
                    ? ` • ${selectedCrop.distanceKm} ${t.kmAway}`
                    : ''}
                </span>
              </div>

              <div className="text-[11px] text-[#526056] font-semibold flex items-center gap-1">
                <Package className="w-3 h-3 text-[#163020] shrink-0" />
                <span className="truncate">
                  {formatWeightSmart(selectedCrop.stock_kg)}
                </span>
              </div>
            </div>
          </div>

          {/* Price Line + Equal-Width Mobile Action Grid */}
          <div className="pt-2.5 border-t border-[#E8E3DA] space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-1">
                <span className="text-lg sm:text-xl font-extrabold text-[#163020]">
                  ₹{selectedTiers.kg}
                </span>
                <span className="text-xs text-[#526056]">/kg</span>
              </div>
              <div className="text-[11px] font-bold text-[#526056]">
                ₹{selectedTiers.man}/Man • ₹{selectedTiers.quintal}/Qtl
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <Link
                to={selectedFarmUrl}
                className="min-h-10 px-2 rounded-xl bg-[#163020] hover:bg-emerald-950 text-[#FAF8F5] text-xs font-bold inline-flex items-center justify-center gap-1"
              >
                <Store className="w-3.5 h-3.5 text-[#D96B27]" />
                Farm
              </Link>
              <Link
                to={`/crop/${selectedCrop.id}`}
                className="min-h-10 px-2 rounded-xl bg-white border border-[#D8D2C5] hover:border-[#163020] text-[#163020] text-xs font-bold inline-flex items-center justify-center gap-1"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                View
              </Link>
              <button
                type="button"
                disabled={Number(selectedCrop.stock_kg) <= 0}
                onClick={() =>
                  addToCart(
                    selectedCrop,
                    Number(selectedCrop.min_order_kg || 1)
                  )
                }
                className="min-h-10 px-2 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer disabled:bg-slate-300"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}