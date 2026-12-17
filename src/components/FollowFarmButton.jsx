import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useApp } from '../context/AppContext'
import { Heart, Loader2, Users } from 'lucide-react'

const COPY = {
  en: {
    follow: 'Follow Farm',
    following: 'Following',
    followers: 'Followers',
    signInHint: 'Sign in to follow this farm and see fresh harvests first.',
    followedToast: 'Now following this farm!',
    unfollowedToast: 'Unfollowed farm.',
  },
  gu: {
    follow: 'ફાર્મ ફોલો કરો',
    following: 'ફોલો કર્યું છે',
    followers: 'ફોલોઅર્સ',
    signInHint: 'તાજો પાક પહેલા જોવા માટે સાઇન ઇન કરીને ફાર્મ ફોલો કરો.',
    followedToast: 'હવે તમે આ ફાર્મને ફોલો કરો છો!',
    unfollowedToast: 'અનફોલો કર્યું.',
  },
  hi: {
    follow: 'फार्म फ़ॉलो करें',
    following: 'फ़ॉलो किया है',
    followers: 'फ़ॉलोअर्स',
    signInHint: 'ताज़ी फसल सबसे पहले देखने के लिए साइन इन करके फार्म फ़ॉलो करें।',
    followedToast: 'अब आप इस फार्म को फ़ॉलो कर रहे हैं!',
    unfollowedToast: 'अनफ़ॉलो किया गया।',
  },
}

export default function FollowFarmButton({
  farmerId,
  farmCode = null,
  compact = false,
  darkSurface = false,
}) {
  const { sessionUser, setShowAuthModal, lang, notify } = useApp()
  const L = COPY[lang] || COPY.en

  const [count, setCount] = useState(0)
  const [following, setFollowing] = useState(false)
  const [busy, setBusy] = useState(false)

  const isOwnFarm = Boolean(sessionUser?.id && farmerId && sessionUser.id === farmerId)

  const loadFollowState = useCallback(async () => {
    if (!farmerId) return

    const { count: totalCount } = await supabase
      .from('farm_follows')
      .select('id', { count: 'exact', head: true })
      .eq('farmer_id', farmerId)

    setCount(totalCount || 0)

    if (sessionUser?.id && sessionUser.id !== farmerId) {
      const { data } = await supabase
        .from('farm_follows')
        .select('id')
        .eq('farmer_id', farmerId)
        .eq('follower_id', sessionUser.id)
        .maybeSingle()
      setFollowing(Boolean(data))
    } else {
      setFollowing(false)
    }
  }, [farmerId, sessionUser?.id])

  useEffect(() => {
    loadFollowState()
    if (!farmerId) return undefined

    const channel = supabase
      .channel(`farm-follows-${farmerId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'farm_follows',
          filter: `farmer_id=eq.${farmerId}`,
        },
        () => {
          loadFollowState()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [farmerId, loadFollowState])

  if (!farmerId) return null

  // If farmer views their own farm, show their live community follower count
  if (isOwnFarm) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-xl font-bold ${
          compact ? 'px-2.5 py-1.5 text-[11px]' : 'min-h-10 px-3.5 text-xs'
        } ${
          darkSurface
            ? 'bg-white/15 border border-white/20 text-[#FAF8F5]'
            : 'bg-[#EFECE6] border border-[#E8E3DA] text-[#163020]'
        }`}
      >
        <Users className="w-3.5 h-3.5 text-[#D96B27]" />
        <span>
          {count} {L.followers}
        </span>
      </span>
    )
  }

  const handleToggle = async (e) => {
    e.preventDefault()
    e.stopPropagation()

    if (!sessionUser) {
      notify(L.signInHint, 'error')
      setShowAuthModal(true)
      return
    }

    setBusy(true)
    if (following) {
      // Optimistic unfollow
      setFollowing(false)
      setCount((c) => Math.max(0, c - 1))
      const { error } = await supabase
        .from('farm_follows')
        .delete()
        .eq('farmer_id', farmerId)
        .eq('follower_id', sessionUser.id)

      if (error) {
        await loadFollowState()
        notify(error.message, 'error')
      } else {
        notify(L.unfollowedToast)
      }
    } else {
      // Optimistic follow
      setFollowing(true)
      setCount((c) => c + 1)
      const { error } = await supabase.from('farm_follows').insert([
        {
          follower_id: sessionUser.id,
          farmer_id: farmerId,
          farm_code: farmCode || null,
        },
      ])

      if (error) {
        await loadFollowState()
        notify(error.message, 'error')
      } else {
        notify(L.followedToast)
      }
    }
    setBusy(false)
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={handleToggle}
      className={`inline-flex items-center gap-1.5 rounded-xl font-bold transition cursor-pointer disabled:opacity-60 ${
        compact ? 'min-h-8 px-2.5 text-[11px]' : 'min-h-10 px-4 text-xs'
      } ${
        following
          ? 'bg-[#D96B27] hover:bg-[#c25d1f] text-white shadow-xs'
          : darkSurface
          ? 'bg-white/15 hover:bg-white/25 border border-white/25 text-[#FAF8F5]'
          : 'bg-white hover:border-[#163020] border border-[#D8D2C5] text-[#163020]'
      }`}
    >
      {busy ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : (
        <Heart
          className={`w-3.5 h-3.5 ${
            following ? 'fill-white text-white' : 'text-[#D96B27]'
          }`}
        />
      )}
      <span>{following ? L.following : L.follow}</span>
      <span
        className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
          following
            ? 'bg-black/20 text-white'
            : darkSurface
            ? 'bg-white/15 text-[#FAF8F5]'
            : 'bg-[#EFECE6] text-[#163020]'
        }`}
      >
        {count}
      </span>
    </button>
  )
}