import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useApp } from '../context/AppContext'
import { getLocalizedCropName } from '../translations'
import { MapPin, ShoppingCart, ExternalLink, X } from 'lucide-react'

export default function FarmMap({ crops }) {
  const { userLoc, lang, t, addToCart } = useApp()
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const markersLayerRef = useRef(null)
  const [selectedCrop, setSelectedCrop] = useState(null)

  // Initialize Leaflet map once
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

    return () => {
      map.remove()
      mapRef.current = null
      markersLayerRef.current = null
    }
  }, [])

  // Update User Pin & Farm Pins whenever location or crops change
  useEffect(() => {
    const map = mapRef.current
    const layer = markersLayerRef.current
    if (!map || !layer) return

    layer.clearLayers()

    // User location pin (blue pulsing dot)
    const userIcon = L.divIcon({
      className: 'agrosetu-user-pin',
      html: `<div style="width:18px;height:18px;background:#2563eb;border:3px solid #ffffff;border-radius:9999px;box-shadow:0 2px 8px rgba(0,0,0,0.35);"></div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    })

    L.marker([userLoc.lat, userLoc.lon], { icon: userIcon })
      .bindTooltip(`You: ${userLoc.label}`, { direction: 'top', offset: [0, -8] })
      .addTo(layer)

    const points = [[userLoc.lat, userLoc.lon]]

    // Farm crop pins (emerald price tags)
    crops.forEach((crop) => {
      if (crop.latitude == null || crop.longitude == null) return
      const lat = Number(crop.latitude)
      const lon = Number(crop.longitude)
      if (Number.isNaN(lat) || Number.isNaN(lon)) return

      points.push([lat, lon])

      const farmIcon = L.divIcon({
        className: 'agrosetu-farm-pin',
        html: `<div style="background:#047857;color:#ffffff;font-weight:800;font-size:11px;padding:4px 9px;border-radius:9999px;border:2px solid #ffffff;box-shadow:0 3px 10px rgba(0,0,0,0.28);white-space:nowrap;display:inline-flex;align-items:center;gap:4px;">🌱 ₹${crop.price_per_kg}</div>`,
        iconSize: [70, 28],
        iconAnchor: [35, 14],
      })

      const marker = L.marker([lat, lon], { icon: farmIcon }).addTo(layer)
      marker.bindTooltip(
        `${getLocalizedCropName(crop, lang)} • ${crop.village}`,
        { direction: 'top', offset: [0, -12] }
      )
      marker.on('click', () => {
        setSelectedCrop(crop)
      })
    })

    if (points.length > 1) {
      map.fitBounds(points, { padding: [45, 45], maxZoom: 12 })
    } else {
      map.setView([userLoc.lat, userLoc.lon], 10)
    }
  }, [crops, userLoc, lang])

  return (
    <div className="relative bg-white rounded-3xl border border-emerald-200 overflow-hidden shadow-xs">
      {/* Live Map Canvas */}
      <div ref={containerRef} className="w-full h-[460px] z-10" />

      {/* Map Legend */}
      <div className="absolute top-3 right-3 z-20 bg-white/95 backdrop-blur px-3 py-1.5 rounded-xl shadow text-[11px] font-bold text-slate-700 flex items-center gap-3 border border-slate-200">
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" />
          Your Area
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-700 inline-block" />
          Verified Farm ({crops.length})
        </span>
      </div>

      {/* Selected Farm Preview Card (Opens when user clicks a map pin) */}
      {selectedCrop && (
        <div className="absolute bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-80 z-20 bg-white rounded-2xl shadow-xl border border-emerald-200 p-4 space-y-2.5">
          <button
            onClick={() => setSelectedCrop(null)}
            className="absolute top-3 right-3 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3 pr-5">
            {selectedCrop.image_url ? (
              <img
                src={selectedCrop.image_url}
                alt={selectedCrop.crop_name}
                className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-xl bg-emerald-50 flex items-center justify-center text-2xl shrink-0">
                🌱
              </div>
            )}
            <div className="min-w-0">
              <div className="font-extrabold text-sm text-slate-900 truncate">
                {getLocalizedCropName(selectedCrop, lang)}
              </div>
              <div className="text-xs text-slate-600 truncate">
                {selectedCrop.farmer_name}
              </div>
              <div className="text-[11px] text-emerald-700 font-bold flex items-center gap-1 mt-0.5">
                <MapPin className="w-3 h-3" />
                {selectedCrop.village}
                {selectedCrop.distanceKm != null
                  ? ` • ${selectedCrop.distanceKm} ${t.kmAway}`
                  : ''}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <div>
              <span className="text-lg font-extrabold text-emerald-700">
                ₹{selectedCrop.price_per_kg}
              </span>
              <span className="text-xs text-slate-500">/kg</span>
            </div>

            <div className="flex items-center gap-1.5">
              <Link
                to={`/crop/${selectedCrop.id}`}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1"
              >
                <ExternalLink className="w-3 h-3" /> View
              </Link>
              <button
                disabled={Number(selectedCrop.stock_kg) <= 0}
                onClick={() =>
                  addToCart(selectedCrop, Number(selectedCrop.min_order_kg || 1))
                }
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:bg-slate-300"
              >
                <ShoppingCart className="w-3 h-3" /> Add
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}