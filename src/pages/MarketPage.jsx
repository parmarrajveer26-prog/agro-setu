import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import CropCard from '../components/CropCard'
import FarmMap from '../components/FarmMap'
import { getDistanceKm } from '../translations'
import { detectGpsLocation } from '../utils/geo'
import { CROP_CATEGORIES } from '../utils/cropCatalog'
import {
  MapPin,
  Navigation,
  Search,
  LayoutGrid,
  Map as MapIcon,
  Globe,
  Loader2,
  Store,
  BadgeCheck,
  Package,
  ArrowRight,
} from 'lucide-react'

export default function MarketPage() {
  const { t, crops, farms, userLoc, setUserLoc, dataLoading, notify } = useApp()

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [maxDistance, setMaxDistance] = useState(500)
  const [viewMode, setViewMode] = useState('grid') // 'grid' | 'farms' | 'map'
  const [locating, setLocating] = useState(false)

  // Worldwide OpenStreetMap Village / Taluka / City Search
  const [placeInput, setPlaceInput] = useState('')
  const [searchingPlace, setSearchingPlace] = useState(false)
  const [placeResults, setPlaceResults] = useState([])

  const handleDetectLocation = async () => {
    setLocating(true)
    try {
      const loc = await detectGpsLocation()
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
      notify(`Location detected: ${loc.label}`)
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setLocating(false)
    }
  }

  const handleGlobalPlaceSearch = async (e) => {
    e.preventDefault()
    const query = placeInput.trim()
    if (query.length < 2) return

    setSearchingPlace(true)
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&q=${encodeURIComponent(
          query
        )}`
      )
      const data = await res.json()
      if (!Array.isArray(data) || data.length === 0) {
        notify(
          'Location not found. Try a nearby village, taluka, or city.',
          'error'
        )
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
    const a = place.address || {}
    const village = a.village || a.town || a.suburb || a.city || ''
    const taluka = a.county || a.city_district || a.town || ''
    const district = a.state_district || a.district || a.city || ''
    const shortName = place.display_name.split(',').slice(0, 2).join(', ')
    setUserLoc({
      label: shortName,
      village,
      taluka,
      district,
      state: a.state || '',
      fullAddress: place.display_name,
      lat: Number(place.lat),
      lon: Number(place.lon),
    })
    setPlaceResults([])
    setPlaceInput('')
    notify(`Location set to ${shortName}!`)
  }

  const approvedCrops = useMemo(
    () =>
      crops
        .filter((c) => c.approval_status === 'Approved')
        .map((c) => ({
          ...c,
          distanceKm: getDistanceKm(
            userLoc.lat,
            userLoc.lon,
            c.latitude,
            c.longitude
          ),
        })),
    [crops, userLoc]
  )

  const filteredCrops = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return approvedCrops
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
          (c.category || '').toLowerCase().includes(q) ||
          (t[c.category] || '').toLowerCase().includes(q) ||
          (c.farmer_name || '').toLowerCase().includes(q) ||
          (c.farm_code || '').toLowerCase().includes(q) ||
          (c.village || '').toLowerCase().includes(q) ||
          (c.taluka || '').toLowerCase().includes(q) ||
          (c.district || '').toLowerCase().includes(q)
        )
      })
      .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999))
  }, [approvedCrops, searchQuery, selectedCategory, maxDistance, t])

  // Build Nearby Verified Farms Directory from farm_directory + active crops
  const nearbyFarms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const map = new Map()

    farms.forEach((f) => {
      const key = f.farm_code || f.id
      map.set(key, {
        key,
        farm_code: f.farm_code,
        farm_name: f.farm_name,
        bio: f.farm_bio,
        village: f.farm_village,
        taluka: f.farm_taluka,
        district: f.farm_district,
        lat: f.farm_lat,
        lon: f.farm_lon,
        crops: [],
      })
    })

    approvedCrops.forEach((c) => {
      const key = c.farm_code || c.farmer_id || c.farmer_name
      if (!map.has(key)) {
        map.set(key, {
          key,
          farm_code: c.farm_code || null,
          farm_name: c.farmer_name,
          bio: '',
          village: c.village,
          taluka: c.taluka,
          district: c.district,
          lat: c.latitude,
          lon: c.longitude,
          crops: [],
        })
      }
      const entry = map.get(key)
      entry.crops.push(c)
      if (!entry.village && c.village) entry.village = c.village
      if (!entry.taluka && c.taluka) entry.taluka = c.taluka
      if (!entry.district && c.district) entry.district = c.district
      if (entry.lat == null && c.latitude != null) entry.lat = c.latitude
      if (entry.lon == null && c.longitude != null) entry.lon = c.longitude
    })

    return Array.from(map.values())
      .filter((f) => f.crops.length > 0 || f.village)
      .map((f) => ({
        ...f,
        distanceKm: getDistanceKm(userLoc.lat, userLoc.lon, f.lat, f.lon),
      }))
      .filter((f) => {
        if (
          maxDistance < 500 &&
          f.distanceKm != null &&
          f.distanceKm > maxDistance
        )
          return false
        if (!q) return true
        return (
          (f.farm_name || '').toLowerCase().includes(q) ||
          (f.farm_code || '').toLowerCase().includes(q) ||
          (f.village || '').toLowerCase().includes(q) ||
          (f.taluka || '').toLowerCase().includes(q) ||
          (f.district || '').toLowerCase().includes(q) ||
          f.crops.some(
            (c) =>
              (c.crop_name || '').toLowerCase().includes(q) ||
              (c.crop_name_gu || '').toLowerCase().includes(q) ||
              (c.crop_name_hi || '').toLowerCase().includes(q)
          )
        )
      })
      .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999))
  }, [farms, approvedCrops, userLoc, maxDistance, searchQuery])

  return (
    <div className="space-y-6 pb-20 md:pb-6">
      {/* Global Auto-GPS Farm Finder Bar */}
      <section className="bg-[#163020] text-[#FAF8F5] rounded-3xl p-5 sm:p-7 space-y-4 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[#D96B27] text-xs font-extrabold uppercase tracking-wide">
              <MapPin className="w-4 h-4" />
              <span>
                {t.nearYou} {userLoc.label}
              </span>
            </div>
            <h1 className="font-editorial text-2xl sm:text-3xl font-extrabold mt-1">
              {t.btnExplore}
            </h1>
            <p className="text-xs text-[#D8E2DC] mt-1">
              Tap Auto-GPS to detect your village, region &amp; city
              automatically—or search any town worldwide or Farm ID (AS-1001).
            </p>
            {(userLoc.village || userLoc.taluka || userLoc.district) && (
              <div className="flex flex-wrap gap-1.5 mt-2.5 text-[11px] font-bold">
                {userLoc.village && (
                  <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-[#FAF8F5]">
                    {t.village}: {userLoc.village}
                  </span>
                )}
                {userLoc.taluka && (
                  <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-[#FAF8F5]">
                    {t.taluka}: {userLoc.taluka}
                  </span>
                )}
                {userLoc.district && (
                  <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-[#FAF8F5]">
                    {t.district}: {userLoc.district}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDetectLocation}
              disabled={locating}
              className="min-h-10 px-4 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {locating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Navigation className="w-4 h-4" />
              )}
              {locating ? t.locating : t.btnFindNear}
            </button>

            <select
              value={maxDistance}
              onChange={(e) => setMaxDistance(Number(e.target.value))}
              className="min-h-10 px-3 rounded-xl bg-[#FAF8F5] text-[#163020] border border-[#E8E3DA] text-xs font-bold outline-none cursor-pointer"
            >
              <option value={15}>Within 15 km</option>
              <option value={35}>Within 35 km</option>
              <option value={75}>Within 75 km</option>
              <option value={200}>Within 200 km</option>
              <option value={500}>All Distances</option>
            </select>
          </div>
        </div>

        {/* Worldwide OpenStreetMap Village / Taluka / City Search */}
        <div className="relative">
          <form onSubmit={handleGlobalPlaceSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Globe className="w-4 h-4 text-[#D8E2DC] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={placeInput}
                onChange={(e) => setPlaceInput(e.target.value)}
                placeholder="Type any village, town, district, or city worldwide (e.g., Chuda, Rajkot, Fresno, Lyon)..."
                className="w-full min-h-11 pl-10 pr-4 rounded-xl bg-white/10 border border-white/25 text-white placeholder-[#D8E2DC]/75 text-xs outline-none focus:border-[#D96B27]"
              />
            </div>
            <button
              type="submit"
              disabled={searchingPlace}
              className="min-h-11 px-4 rounded-xl bg-[#FAF8F5] hover:bg-white text-[#163020] font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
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

      {/* Search + View Switcher (Crops | Farms | Map) */}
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

          <div className="flex items-center bg-[#EFECE6] border border-[#E8E3DA] rounded-xl p-1 shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`min-h-9 px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[#163020] text-white shadow-xs'
                  : 'text-[#526056] hover:text-[#163020]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Crops
            </button>
            <button
              type="button"
              onClick={() => setViewMode('farms')}
              className={`min-h-9 px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                viewMode === 'farms'
                  ? 'bg-[#163020] text-white shadow-xs'
                  : 'text-[#526056] hover:text-[#163020]'
              }`}
            >
              <Store className="w-3.5 h-3.5" /> Farms ({nearbyFarms.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`min-h-9 px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                viewMode === 'map'
                  ? 'bg-[#163020] text-white shadow-xs'
                  : 'text-[#526056] hover:text-[#163020]'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" /> Map
            </button>
          </div>
        </div>

        {/* All 10 Global Category Pills */}
        {viewMode !== 'farms' && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {CROP_CATEGORIES.map((cat) => (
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
        )}
      </div>

      {/* Results: Crops Grid, Verified Farms Directory, or Live Map */}
      {dataLoading ? (
        <div className="bg-white rounded-3xl border border-[#E8E3DA] text-center py-14 text-[#526056] text-sm">
          Loading fresh farm harvests...
        </div>
      ) : viewMode === 'map' ? (
        <FarmMap crops={filteredCrops} />
      ) : viewMode === 'farms' ? (
        nearbyFarms.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#E8E3DA] p-12 text-center text-[#526056] text-sm">
            No verified farms match your current search or distance filter.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {nearbyFarms.map((farm) => {
              const ref = farm.farm_code || encodeURIComponent(farm.farm_name)
              return (
                <Link
                  key={farm.key}
                  to={`/farm/${ref}`}
                  className="bg-white rounded-3xl border border-[#E8E3DA] p-5 shadow-xs hover:shadow-md hover:border-[#163020] transition flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      {farm.farm_code ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EFECE6] text-[#163020] text-[11px] font-extrabold">
                          <BadgeCheck className="w-3.5 h-3.5 text-[#D96B27]" />
                          ID: {farm.farm_code}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EFECE6] text-[#163020] text-[11px] font-extrabold">
                          <Store className="w-3.5 h-3.5 text-[#D96B27]" />
                          Verified Farm
                        </span>
                      )}

                      {farm.distanceKm != null && (
                        <span className="text-xs font-bold text-[#163020] flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#D96B27]" />
                          {farm.distanceKm} km
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="font-editorial text-xl font-extrabold text-[#163020]">
                        {farm.farm_name}
                      </h3>
                      <p className="text-xs text-[#526056] mt-0.5">
                        {[farm.village, farm.taluka, farm.district]
                          .filter(Boolean)
                          .join(', ')}
                      </p>
                    </div>

                    {farm.bio && (
                      <p className="text-xs text-[#526056] line-clamp-2">
                        {farm.bio}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#E8E3DA] flex items-center justify-between text-xs font-bold">
                    <span className="text-[#526056] flex items-center gap-1">
                      <Package className="w-3.5 h-3.5 text-[#163020]" />
                      {farm.crops.length} Active{' '}
                      {farm.crops.length === 1 ? 'Harvest' : 'Harvests'}
                    </span>
                    <span className="text-[#D96B27] inline-flex items-center gap-1">
                      Visit Farm <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              )
            })}
          </div>
        )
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