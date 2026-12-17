import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useApp } from '../context/AppContext'
import { getDistanceKm, getLocalizedCropName } from '../translations'
import { formatNum } from '../utils/units'
import FollowFarmButton from './FollowFarmButton'
import {
  Flame,
  Store,
  Sparkles,
  MapPin,
  Clock,
  X,
  ExternalLink,
  ShoppingCart,
  BadgeCheck,
  Trash2,
  Radio,
  Heart,
  Plus,
} from 'lucide-react'

const COPY = {
  en: {
    eyebrow: 'Live 24h Field Pulse & Fair Days',
    title: 'Fresh Right Now Around You',
    allTab: 'All Live',
    fairTab: 'Fair Day Markets',
    followingTab: 'Following',
    emptyAll:
      'No live updates in the last 24 hours. Farmers can post a Morning Pick or Fair Day stall check-in from Farmer Studio.',
    emptyFair: 'No farmers have checked into a Fair Day / Farmers’ Market today yet.',
    emptyFollowing:
      'Follow your favorite farms to see their morning picks and market stalls here first.',
    postCta: 'Post Live Pulse',
    types: {
      fresh_pick: 'Fresh Pick',
      market_day: 'Fair Day Live',
      harvest_drop: 'Harvest Drop',
    },
    stallLabel: 'Live Market Stall',
    linkedHarvest: 'Linked Harvest',
    visitFarm: 'Visit Farm',
    viewCrop: 'View',
    addBasket: 'Add',
    remove: 'Remove',
    justNow: 'Just now',
  },
  gu: {
    eyebrow: 'લાઈવ ૨૪ કલાક ફિલ્ડ પલ્સ અને હાટ બજાર',
    title: 'તમારી આસપાસ અત્યારે તાજું',
    allTab: 'બધા લાઈવ',
    fairTab: 'ફેર ડે / હાટ બજાર',
    followingTab: 'ફોલો કરેલા',
    emptyAll:
      'છેલ્લા ૨૪ કલાકમાં કોઈ લાઈવ અપડેટ નથી. ખેડૂતો સ્ટુડિયોમાંથી સવારની લણણી કે હાટ બજારનું લાઈવ અપડેટ મૂકી શકે છે.',
    emptyFair: 'આજે હજુ કોઈ ખેડૂતે ફેર ડે / હાટ બજારમાં ચેક-ઇન કર્યું નથી.',
    emptyFollowing:
      'તમારા મનપસંદ ખેતરોને ફોલો કરો જેથી તેમનો તાજો પાક અહીં સૌથી પહેલા દેખાય.',
    postCta: 'લાઈવ અપડેટ મૂકો',
    types: {
      fresh_pick: 'તાજી લણણી',
      market_day: 'હાટ બજાર લાઈવ',
      harvest_drop: 'હાર્વેસ્ટ ડ્રોપ',
    },
    stallLabel: 'લાઈવ માર્કેટ સ્ટોલ',
    linkedHarvest: 'જોડાયેલ પાક',
    visitFarm: 'ફાર્મ પેજ',
    viewCrop: 'જુઓ',
    addBasket: 'ઉમેરો',
    remove: 'કાઢો',
    justNow: 'હમણાં જ',
  },
  hi: {
    eyebrow: 'लाइव 24 घंटे फ़ील्ड पल्स और हाट बाज़ार',
    title: 'आपके आस-पास अभी ताज़ा',
    allTab: 'सभी लाइव',
    fairTab: 'फेयर डे / हाट बाज़ार',
    followingTab: 'फ़ॉलो किए गए',
    emptyAll:
      'पिछले 24 घंटों में कोई लाइव अपडेट नहीं है। किसान स्टूडियो से सुबह की कटाई या हाट बाज़ार का लाइव चेक-इन डाल सकते हैं।',
    emptyFair: 'आज अभी तक किसी किसान ने फेयर डे / हाट बाज़ार में चेक-इन नहीं किया है।',
    emptyFollowing:
      'अपने पसंदीदा फार्म फ़ॉलो करें ताकि उनकी ताज़ी फसल यहाँ सबसे पहले दिखे।',
    postCta: 'लाइव अपडेट डालें',
    types: {
      fresh_pick: 'ताज़ी तुड़ाई',
      market_day: 'हाट बाज़ार लाइव',
      harvest_drop: 'हार्वेस्ट ड्रॉप',
    },
    stallLabel: 'लाइव मार्केट स्टॉल',
    linkedHarvest: 'जुड़ी हुई फसल',
    visitFarm: 'फार्म पेज',
    viewCrop: 'देखें',
    addBasket: 'जोड़ें',
    remove: 'हटाएं',
    justNow: 'अभी-अभी',
  },
}

function formatTimeAgo(isoString, justNow) {
  if (!isoString) return justNow
  const mins = Math.floor(Math.max(0, Date.now() - new Date(isoString).getTime()) / 60000)
  if (mins < 1) return justNow
  if (mins < 60) return `${mins}m ago`
  return `${Math.floor(mins / 60)}h ago`
}

export default function FieldPulseStrip() {
  const { lang, t, crops, userLoc, sessionUser, isFarmer, isAdmin, addToCart, notify } = useApp()
  const L = COPY[lang] || COPY.en

  const [pulses, setPulses] = useState([])
  const [followedIds, setFollowedIds] = useState(() => new Set())
  const [filter, setFilter] = useState('all')
  const [activePulse, setActivePulse] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  const loadPulses = useCallback(async () => {
    const { data, error } = await supabase
      .from('field_pulses')
      .select('*')
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(24)

    if (!error && Array.isArray(data)) setPulses(data)
  }, [])

  const loadFollowedFarms = useCallback(async () => {
    if (!sessionUser?.id) {
      setFollowedIds(new Set())
      return
    }
    const { data, error } = await supabase
      .from('farm_follows')
      .select('farmer_id')
      .eq('follower_id', sessionUser.id)

    if (!error && Array.isArray(data)) {
      setFollowedIds(new Set(data.map((r) => r.farmer_id)))
    }
  }, [sessionUser?.id])

  useEffect(() => {
    loadPulses()
    const channel = supabase
      .channel('agro-setu-field-pulses-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'field_pulses' }, loadPulses)
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [loadPulses])

  useEffect(() => {
    loadFollowedFarms()
    if (!sessionUser?.id) return undefined

    const channel = supabase
      .channel(`agro-setu-my-follows-${sessionUser.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'farm_follows', filter: `follower_id=eq.${sessionUser.id}` },
        loadFollowedFarms
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [sessionUser?.id, loadFollowedFarms])

  useEffect(() => {
    if (activePulse && !pulses.some((p) => p.id === activePulse.id)) {
      setActivePulse(null)
    }
  }, [pulses, activePulse])

  const enrichedPulses = useMemo(() => {
    return pulses
      .map((p) => ({
        ...p,
        distanceKm: getDistanceKm(userLoc?.lat, userLoc?.lon, p.latitude, p.longitude),
        isFollowed: followedIds.has(p.farmer_id),
      }))
      .sort((a, b) => {
        if (a.isFollowed !== b.isFollowed) return a.isFollowed ? -1 : 1
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      })
  }, [pulses, userLoc, followedIds])

  const marketDayCount = useMemo(
    () => enrichedPulses.filter((p) => p.pulse_type === 'market_day').length,
    [enrichedPulses]
  )
  const followingCount = useMemo(
    () => enrichedPulses.filter((p) => p.isFollowed).length,
    [enrichedPulses]
  )

  const visiblePulses = useMemo(() => {
    if (filter === 'market_day') return enrichedPulses.filter((p) => p.pulse_type === 'market_day')
    if (filter === 'following') return enrichedPulses.filter((p) => p.isFollowed)
    return enrichedPulses
  }, [enrichedPulses, filter])

  const activeLinkedCrop = useMemo(() => {
    if (!activePulse?.crop_id) return null
    return crops.find((c) => c.id === activePulse.crop_id && c.approval_status === 'Approved') || null
  }, [activePulse, crops])

  const handleDeletePulse = async (pulseId) => {
    setDeletingId(pulseId)
    const { error } = await supabase.from('field_pulses').delete().eq('id', pulseId)
    setDeletingId(null)
    if (error) {
      notify(error.message, 'error')
      return
    }
    setActivePulse(null)
    notify('Field pulse removed.')
    loadPulses()
  }

  return (
    <section className="space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#D96B27]">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            {L.eyebrow}
          </span>
          <h2 className="font-editorial text-2xl sm:text-3xl font-extrabold text-[#163020] mt-0.5">
            {L.title}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {[
            { id: 'all', label: `${L.allTab} (${enrichedPulses.length})` },
            { id: 'market_day', label: `${L.fairTab} (${marketDayCount})` },
            { id: 'following', label: `${L.followingTab} (${followingCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-extrabold border transition cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#163020] text-[#FAF8F5] border-[#163020]'
                  : 'bg-white text-[#526056] border-[#E8E3DA] hover:border-[#163020]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {visiblePulses.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-[#D8D2C5] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-[#526056] max-w-2xl">
            {filter === 'market_day'
              ? L.emptyFair
              : filter === 'following'
              ? L.emptyFollowing
              : L.emptyAll}
          </p>
          {isFarmer && (
            <Link
              to="/farmer"
              className="min-h-10 px-4 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              {L.postCta}
            </Link>
          )}
        </div>
      ) : (
        <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-1.5 snap-x snap-mandatory">
          {visiblePulses.map((pulse) => {
            const isMarketDay = pulse.pulse_type === 'market_day'
            const isDrop = pulse.pulse_type === 'harvest_drop'
            const badgeText = L.types[pulse.pulse_type] || L.types.fresh_pick

            return (
              <button
                key={pulse.id}
                type="button"
                onClick={() => setActivePulse(pulse)}
                className={`snap-start shrink-0 w-64 sm:w-72 text-left rounded-3xl overflow-hidden bg-white border-2 transition hover:shadow-md cursor-pointer flex flex-col ${
                  isMarketDay
                    ? 'border-[#D96B27]'
                    : pulse.isFollowed
                    ? 'border-[#163020]'
                    : 'border-[#E8E3DA] hover:border-[#163020]'
                }`}
              >
                <div className="relative h-36 w-full bg-gradient-to-br from-[#163020] to-[#264D36] flex items-center justify-center overflow-hidden">
                  {pulse.image_url ? (
                    <img
                      src={pulse.image_url}
                      alt={pulse.farm_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-center px-4 text-[#FAF8F5]">
                      {isMarketDay ? (
                        <Store className="w-9 h-9 text-[#D96B27] mx-auto mb-1" />
                      ) : isDrop ? (
                        <Flame className="w-9 h-9 text-[#D96B27] mx-auto mb-1" />
                      ) : (
                        <Sparkles className="w-9 h-9 text-[#D96B27] mx-auto mb-1" />
                      )}
                      <div className="font-editorial text-sm font-bold line-clamp-2">
                        {pulse.market_name || pulse.farm_name}
                      </div>
                    </div>
                  )}

                  <span
                    className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold inline-flex items-center gap-1 ${
                      isMarketDay ? 'bg-[#D96B27] text-white' : 'bg-[#163020]/90 text-[#FAF8F5]'
                    }`}
                  >
                    {isMarketDay ? (
                      <Store className="w-3 h-3" />
                    ) : isDrop ? (
                      <Flame className="w-3 h-3 text-[#D96B27]" />
                    ) : (
                      <Sparkles className="w-3 h-3 text-[#D96B27]" />
                    )}
                    {badgeText}
                  </span>

                  <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/55 text-white text-[10px] font-bold">
                    {formatTimeAgo(pulse.created_at, L.justNow)}
                  </span>

                  {pulse.isFollowed && (
                    <span className="absolute bottom-2.5 right-2.5 w-6 h-6 rounded-full bg-[#D96B27] text-white flex items-center justify-center">
                      <Heart className="w-3 h-3 fill-white" />
                    </span>
                  )}
                </div>

                <div className="p-3.5 flex-1 flex flex-col justify-between space-y-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-extrabold text-sm text-[#163020] truncate">
                        {pulse.farm_name}
                      </span>
                      {pulse.farm_code && (
                        <BadgeCheck className="w-3.5 h-3.5 text-[#D96B27] shrink-0" />
                      )}
                    </div>
                    {isMarketDay && pulse.market_name && (
                      <div className="text-[11px] font-extrabold text-[#D96B27] truncate mt-0.5">
                        {pulse.market_name}
                        {pulse.stall_info ? ` • ${pulse.stall_info}` : ''}
                      </div>
                    )}
                    <p className="text-xs text-[#526056] line-clamp-2 mt-1 leading-relaxed">
                      {pulse.caption}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-[#E8E3DA] flex items-center justify-between text-[11px] font-bold text-[#526056]">
                    <span className="truncate flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#D96B27] shrink-0" />
                      {pulse.village || pulse.district || 'Verified Farm'}
                    </span>
                    {pulse.distanceKm != null && (
                      <span className="shrink-0 text-[#163020]">{pulse.distanceKm} km</span>
                    )}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      )}

      {activePulse && (
        <div
          onClick={() => setActivePulse(null)}
          className="fixed inset-0 z-50 h-[100dvh] bg-[#163020]/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain bg-[#FAF8F5] rounded-3xl border border-[#E8E3DA] shadow-2xl"
          >
            <div className="relative h-56 bg-[#163020] flex items-center justify-center">
              {activePulse.image_url ? (
                <img
                  src={activePulse.image_url}
                  alt={activePulse.farm_name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center px-6 text-[#FAF8F5]">
                  <Store className="w-12 h-12 text-[#D96B27] mx-auto mb-2" />
                  <div className="font-editorial text-2xl font-extrabold">
                    {activePulse.farm_name}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setActivePulse(null)}
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>

              <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#D96B27] text-white text-xs font-extrabold inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {L.types[activePulse.pulse_type] || L.types.fresh_pick} •{' '}
                {formatTimeAgo(activePulse.created_at, L.justNow)}
              </span>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="font-editorial text-xl font-extrabold text-[#163020] flex items-center gap-1.5 flex-wrap">
                    <span>{activePulse.farm_name}</span>
                    {activePulse.farm_code && (
                      <span className="px-2 py-0.5 rounded-full bg-[#EFECE6] text-[10px] font-extrabold text-[#163020]">
                        {activePulse.farm_code}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#526056] flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-[#D96B27]" />
                    {[activePulse.village, activePulse.district].filter(Boolean).join(', ')}
                    {activePulse.distanceKm != null ? ` • ${activePulse.distanceKm} ${t.kmAway}` : ''}
                  </div>
                </div>

                <FollowFarmButton
                  farmerId={activePulse.farmer_id}
                  farmCode={activePulse.farm_code}
                  compact
                />
              </div>

              {activePulse.pulse_type === 'market_day' &&
                (activePulse.market_name || activePulse.stall_info) && (
                  <div className="p-3.5 rounded-2xl bg-orange-50 border border-[#D96B27]/40 space-y-0.5">
                    <div className="text-[11px] font-extrabold uppercase tracking-wide text-[#D96B27] flex items-center gap-1">
                      <Store className="w-3.5 h-3.5" />
                      {L.stallLabel}
                    </div>
                    <div className="text-sm font-extrabold text-[#163020]">
                      {activePulse.market_name}
                    </div>
                    {activePulse.stall_info && (
                      <div className="text-xs font-semibold text-[#526056]">
                        {activePulse.stall_info}
                      </div>
                    )}
                  </div>
                )}

              <p className="text-sm text-[#163020] leading-relaxed font-medium">
                {activePulse.caption}
              </p>

              {activeLinkedCrop && (
                <div className="p-3.5 rounded-2xl bg-white border border-[#E8E3DA] flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[10px] font-extrabold uppercase tracking-wide text-[#526056]">
                      {L.linkedHarvest}
                    </div>
                    <div className="font-bold text-sm text-[#163020] truncate">
                      {getLocalizedCropName(activeLinkedCrop, lang)}
                    </div>
                    <div className="text-xs font-extrabold text-[#D96B27]">
                      ₹{formatNum(activeLinkedCrop.price_per_kg)}/kg
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Link
                      to={`/crop/${activeLinkedCrop.id}`}
                      onClick={() => setActivePulse(null)}
                      className="min-h-9 px-3 rounded-xl bg-[#EFECE6] text-[#163020] text-xs font-bold inline-flex items-center gap-1"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      {L.viewCrop}
                    </Link>
                    <button
                      type="button"
                      disabled={Number(activeLinkedCrop.stock_kg) <= 0}
                      onClick={() => {
                        addToCart(activeLinkedCrop, Number(activeLinkedCrop.min_order_kg || 1))
                        setActivePulse(null)
                      }}
                      className="min-h-9 px-3 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:bg-slate-300"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      {L.addBasket}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E8E3DA]">
                <Link
                  to={`/farm/${activePulse.farm_code || encodeURIComponent(activePulse.farm_name)}`}
                  onClick={() => setActivePulse(null)}
                  className="flex-1 min-h-11 px-4 rounded-xl bg-[#163020] hover:bg-emerald-950 text-[#FAF8F5] text-xs font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <Store className="w-4 h-4 text-[#D96B27]" />
                  {L.visitFarm}
                </Link>

                {(isAdmin || sessionUser?.id === activePulse.farmer_id) && (
                  <button
                    type="button"
                    disabled={deletingId === activePulse.id}
                    onClick={() => handleDeletePulse(activePulse.id)}
                    className="min-h-11 px-3.5 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" />
                    {L.remove}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}