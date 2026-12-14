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

const MARKET_CATEGORIES = ['All', 'Vegetables', 'Fruits', 'Grains', 'Spices', 'Dairy']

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
        if (
          selectedCategory !== 'All' &&
          (c.category || '').toLowerCase() !== selectedCategory.toLowerCase()
        )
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
    <div className="space-y-6 pb-20 md:pb-6">
      {/* Global Hyperlocal Farm Finder Bar */}
      <section className="bg-[#163020] text-[#FAF8F5] rounded-3xl p-5 sm:p-7 space-y-4 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-[#D96B27] text-xs font-extrabold uppercase tracking-wide">
              <MapPin className="w-4 h-4" />
              {t.nearYou} {userLoc.label}
            </div>
            <h1 className="font-editorial text-2xl sm:text-3xl font-extrabold mt-1">
              Explore Verified Local Farms
            </h1>
            <p className="text-xs text-[#D8E2DC] mt-1">
              Search any village, town, or city worldwide—or use live GPS to
              discover fresh harvests around you.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDetectLocation}
              disabled={locating}
              className="min-h-10 px-4 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Navigation className="w-4 h-4" />
              {locating ? t.locating : t.btnFindNear}
            </button>

            <select
              onChange={(e) => setUserLoc(AREA_COORDS[e.target.value])}
              defaultValue="Chuda"
              className="min-h-10 px-3 rounded-xl bg-[#FAF8F5] text-[#163020] text-xs font-bold outline-none"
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
              className="min-h-10 px-3 rounded-xl bg-white/10 text-[#FAF8F5] border border-white/20 text-xs font-bold outline-none"
            >
              <option value={15} className="text-[#163020]">Within 15 km</option>
              <option value={35} className="text-[#163020]">Within 35 km</option>
              <option value={75} className="text-[#163020]">Within 75 km</option>
              <option value={200} className="text-[#163020]">Within 200 km</option>
              <option value={500} className="text-[#163020]">All Distances</option>
            </select>
          </div>
        </div>

        {/* Worldwide OpenStreetMap Town/City Search */}
        <div className="relative">
          <form onSubmit={handleGlobalPlaceSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Globe className="w-4 h-4 text-[#D8E2DC] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={placeInput}
                onChange={(e) => setPlaceInput(e.target.value)}
                placeholder="Type any village, town, or city anywhere (e.g., Rajkot, Ahmedabad, Austin)..."
                className="w-full min-h-11 pl-10 pr-4 rounded-xl bg-white/10 border border-white/20 text-white placeholder-[#D8E2DC]/70 text-xs outline-none focus:border-[#D96B27]"
              />
            </div>
            <button
              type="submit"
              disabled={searchingPlace}
              className="min-h-11 px-4 rounded-xl bg-[#FAF8F5] hover:bg-white text-[#163020] font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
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
            <div className="absolute left-0 right-0 mt-1.5 bg-white text-[#163020] rounded-2xl shadow-xl border border-[#E8E3DA] overflow-hidden z-30">
              {placeResults.map((place) => (
                <button
                  key={place.place_id}
                  type="button"
                  onClick={() => pickPlaceResult(place)}
                  className="w-full text-left px-4 py-3 text-xs hover:bg-[#FAF8F5] border-b border-[#E8E3DA] last:border-b-0 flex items-center gap-2 cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#D96B27] shrink-0" />
                  <span className="truncate">{place.display_name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Crop Search + Category Pills + Grid/Map Switcher */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#526056] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full min-h-11 pl-10 pr-4 bg-white border border-[#E8E3DA] rounded-xl text-sm text-[#163020] outline-none focus:border-[#163020]"
            />
          </div>

          {/* Grid vs Live Map Toggle */}
          <div className="flex items-center bg-[#EFECE6] border border-[#E8E3DA] rounded-xl p-1 shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`min-h-9 px-3.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[#163020] text-white shadow-xs'
                  : 'text-[#526056] hover:text-[#163020]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Grid
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`min-h-9 px-3.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                viewMode === 'map'
                  ? 'bg-[#163020] text-white shadow-xs'
                  : 'text-[#526056] hover:text-[#163020]'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" /> Live Map
            </button>
          </div>
        </div>

        {/* Scrollable Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {MARKET_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 px-4 py-2 rounded-full text-xs font-bold border transition cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#163020] text-white border-[#163020]'
                  : 'bg-white border-[#E8E3DA] text-[#526056] hover:border-[#163020]'
              }`}
            >
              {cat === 'All' ? t.allCategories : t[cat] || cat}
            </button>
          ))}
        </div>
      </div>

      {/* Results: Grid View or Interactive Map View */}
      {dataLoading ? (
        <div className="bg-white rounded-3xl border border-[#E8E3DA] text-center py-14 text-[#526056] text-sm">
          Loading fresh farm harvests...
        </div>
      ) : viewMode === 'map' ? (
        <FarmMap crops={filteredCrops} />
      ) : filteredCrops.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E8E3DA] p-12 text-center text-[#526056] text-sm">
          {t.noCropsFound}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCrops.map((crop) => (
            <CropCard key={crop.id} crop={crop} />
          ))}
        </div>
      )}
    </div>
  )
}