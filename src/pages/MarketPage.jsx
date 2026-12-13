import { useMemo, useState } from 'react'
import { useApp } from '../context/AppContext'
import CropCard from '../components/CropCard'
import FarmMap from '../components/FarmMap'
import { AREA_COORDS, getDistanceKm } from '../translations'
import {
  MapPin,
  Navigation,
  Search,
  LayoutGrid,
  Map as MapIcon,
  Globe,
  Loader2,
} from 'lucide-react'

export default function MarketPage() {
  const { t, crops, userLoc, setUserLoc, dataLoading, notify } = useApp()

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [maxDistance, setMaxDistance] = useState(500)
  const [viewMode, setViewMode] = useState('grid') // 'grid' | 'map'
  const [locating, setLocating] = useState(false)

  // Worldwide OpenStreetMap City / Village Search
  const [placeInput, setPlaceInput] = useState('')
  const [searchingPlace, setSearchingPlace] = useState(false)
  const [placeResults, setPlaceResults] = useState([])

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      notify('GPS not supported. Search any town or city below.', 'error')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLoc({
          label: 'Your Live GPS Location',
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
        })
        setLocating(false)
        notify('Live GPS detected! Farms sorted by nearest distance.')
      },
      () => {
        setLocating(false)
        notify('GPS blocked. Use the global town/city search box.', 'error')
      }
    )
  }

  const handleGlobalPlaceSearch = async (e) => {
    e.preventDefault()
    const query = placeInput.trim()
    if (query.length < 2) return

    setSearchingPlace(true)
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(
          query
        )}`
      )
      const data = await res.json()
      if (!Array.isArray(data) || data.length === 0) {
        notify('Location not found. Try a nearby town or city name.', 'error')
        setPlaceResults([])
      } else {
        setPlaceResults(data)
      }
    } catch {
      notify('Could not search location right now. Check internet.', 'error')
    } finally {
      setSearchingPlace(false)
    }
  }

  const pickPlaceResult = (place) => {
    const shortName = place.display_name.split(',').slice(0, 2).join(', ')
    setUserLoc({
      label: shortName,
      lat: Number(place.lat),
      lon: Number(place.lon),
    })
    setPlaceResults([])
    setPlaceInput('')
    notify(`Location set to ${shortName}!`)
  }

  const filteredCrops = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return crops
      .filter((c) => c.approval_status === 'Approved')
      .map((c) => ({
        ...c,
        distanceKm: getDistanceKm(
          userLoc.lat,
          userLoc.lon,
          c.latitude,
          c.longitude
        ),
      }))
      .filter((c) => {
        if (selectedCategory !== 'All' && c.category !== selectedCategory)
          return false
        if (
          maxDistance < 500 &&
          c.distanceKm != null &&
          c.distanceKm > maxDistance
        )
          return false
        if (!q) return true
        return (
          (c.crop_name || '').toLowerCase().includes(q) ||
          (c.crop_name_gu || '').toLowerCase().includes(q) ||
          (c.crop_name_hi || '').toLowerCase().includes(q) ||
          (c.farmer_name || '').toLowerCase().includes(q) ||
          (c.village || '').toLowerCase().includes(q) ||
          (c.taluka || '').toLowerCase().includes(q) ||
          (c.district || '').toLowerCase().includes(q)
        )
      })
      .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999))
  }, [crops, searchQuery, selectedCategory, userLoc, maxDistance])

  return (
    <div className="space-y-6">
      {/* Global Hyperlocal Farm Finder Bar */}
      <div className="bg-emerald-800 text-white rounded-3xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-amber-300 text-xs font-bold uppercase tracking-wide">
              <MapPin className="w-4 h-4" />
              {t.nearYou} {userLoc.label}
            </div>
            <p className="text-xs text-emerald-100 mt-1">
              Search any village, town, or city worldwide—or use live GPS to
              discover farms around you.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleDetectLocation}
              disabled={locating}
              className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Navigation className="w-4 h-4" />
              {locating ? t.locating : t.btnFindNear}
            </button>

            <select
              onChange={(e) => setUserLoc(AREA_COORDS[e.target.value])}
              defaultValue="Chuda"
              className="px-3 py-2 rounded-xl bg-white text-slate-900 text-xs font-semibold outline-none"
            >
              {Object.entries(AREA_COORDS).map(([key, area]) => (
                <option key={key} value={key}>
                  {area.label}
                </option>
              ))}
            </select>

            <select
              value={maxDistance}
              onChange={(e) => setMaxDistance(Number(e.target.value))}
              className="px-3 py-2 rounded-xl bg-emerald-950 text-emerald-100 border border-emerald-600 text-xs font-semibold outline-none"
            >
              <option value={15}>Within 15 km</option>
              <option value={35}>Within 35 km</option>
              <option value={75}>Within 75 km</option>
              <option value={200}>Within 200 km</option>
              <option value={500}>All Distances</option>
            </select>
          </div>
        </div>

        {/* Worldwide OpenStreetMap Town/City Search */}
        <div className="relative">
          <form onSubmit={handleGlobalPlaceSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Globe className="w-4 h-4 text-emerald-300 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={placeInput}
                onChange={(e) => setPlaceInput(e.target.value)}
                placeholder="Type any village, town, or city anywhere (e.g., Rajkot, Ahmedabad, Austin)..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-emerald-900/70 border border-emerald-600 text-white placeholder-emerald-200/70 text-xs outline-none focus:border-amber-300"
              />
            </div>
            <button
              type="submit"
              disabled={searchingPlace}
              className="px-4 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-900 font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              {searchingPlace ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Search className="w-3.5 h-3.5" />
              )}
              Set Area
            </button>
          </form>

          {placeResults.length > 0 && (
            <div className="absolute left-0 right-0 mt-1.5 bg-white text-slate-900 rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-30">
              {placeResults.map((place) => (
                <button
                  key={place.place_id}
                  onClick={() => pickPlaceResult(place)}
                  className="w-full text-left px-4 py-2.5 text-xs hover:bg-emerald-50 border-b border-slate-100 last:border-b-0 flex items-center gap-2 cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="truncate">{place.display_name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Crop Search + Category Pills + Grid/Map Switcher */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {['All', 'Spices', 'Grains', 'Fruits', 'Vegetables'].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-emerald-50'
                }`}
              >
                {cat === 'All' ? t.allCategories : t[cat] || cat}
              </button>
            ))}
          </div>

          {/* Grid vs Live Map Toggle */}
          <div className="flex items-center bg-white border border-slate-200 rounded-xl p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Grid
            </button>
            <button
              onClick={() => setViewMode('map')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                viewMode === 'map'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" /> Live Map
            </button>
          </div>
        </div>
      </div>

      {/* Results: Grid View or Interactive Map View */}
      {dataLoading ? (
        <div className="text-center py-14 text-slate-500">Loading crops...</div>
      ) : viewMode === 'map' ? (
        <FarmMap crops={filteredCrops} />
      ) : filteredCrops.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500">
          {t.noCropsFound}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCrops.map((crop) => (
            <CropCard key={crop.id} crop={crop} />
          ))}
        </div>
      )}
    </div>
  )
}