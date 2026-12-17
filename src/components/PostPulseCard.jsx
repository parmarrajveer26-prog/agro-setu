import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useApp } from '../context/AppContext'
import { getLocalizedCropName } from '../translations'
import {
  Radio,
  Camera,
  Store,
  Sparkles,
  Flame,
  ChevronDown,
  ChevronUp,
  Loader2,
  CheckCircle,
  Trash2,
  Send,
} from 'lucide-react'

const COPY = {
  en: {
    barTitle: 'Live 24h Field Pulse & Fair Day Check-In',
    barSub: 'Post a fresh morning pick or check into today’s Farmers’ Market stall.',
    activeCount: 'live now',
    types: [
      { id: 'fresh_pick', label: 'Fresh Pick', icon: Sparkles },
      { id: 'market_day', label: 'Fair Day / Market', icon: Store },
      { id: 'harvest_drop', label: 'Harvest Drop', icon: Flame },
    ],
    quickPicks: {
      fresh_pick: [
        'Picked fresh this morning — ready at farm gate!',
        'Just harvested natural produce — order for today’s batch.',
      ],
      market_day: [
        'At the Farmers’ Market today! Pre-order to skip the line at our stall.',
        'Fresh produce loaded at our market stall — limited crates today!',
      ],
      harvest_drop: ['Harvest Drop is filling up fast — reserve yours before cutoff!'],
    },
    marketLabel: 'Farmers’ Market / Fair Name *',
    marketPh: 'e.g., Saturday Town Market / Sunday Haat',
    stallLabel: 'Stall Number & Hours (Optional)',
    stallPh: 'e.g., Stall #12 • 7 AM – 1 PM',
    captionLabel: 'Short Live Update *',
    captionPh: 'e.g., 30 kg sweet Kesar mangoes just picked at 6 AM!',
    linkLabel: 'Link One of Your Active Crops (Optional)',
    noCrop: 'No linked crop (Farm profile only)',
    addPhoto: 'Add Photo (Optional)',
    photoReady: 'Photo Attached',
    goLiveBtn: 'Go Live for 24 Hours',
    posting: 'Going Live...',
    yourLive: 'Your Active 24h Updates',
    marketErr: 'Enter the Farmers’ Market or Fair name.',
    captionErr: 'Write a short update (at least 3 characters).',
  },
  gu: {
    barTitle: 'લાઈવ ૨૪ કલાક ફિલ્ડ પલ્સ અને હાટ બજાર ચેક-ઇન',
    barSub: 'સવારની તાજી લણણીનો ૧ ફોટો મૂકો અથવા આજના લોકલ માર્કેટ સ્ટોલની જાણ કરો.',
    activeCount: 'હાલ લાઈવ',
    types: [
      { id: 'fresh_pick', label: 'તાજી લણણી', icon: Sparkles },
      { id: 'market_day', label: 'ફેર ડે / હાટ બજાર', icon: Store },
      { id: 'harvest_drop', label: 'હાર્વેસ્ટ ડ્રોપ', icon: Flame },
    ],
    quickPicks: {
      fresh_pick: [
        'આજે સવારે જ ઉતારેલો તાજો પાક — ખેતર પરથી સીધો ઉપલબ્ધ!',
        'પ્રાકૃતિક તાજો પાક તૈયાર છે — આજના બેચ માટે ઓર્ડર કરો.',
      ],
      market_day: [
        'આજે હાટ બજારમાં છીએ! લાઇનમાં ઉભા રહ્યા વગર સીધો સ્ટોલ પરથી લો.',
        'માર્કેટ સ્ટોલ પર તાજો પાક આવી ગયો છે — મર્યાદિત જથ્થો!',
      ],
      harvest_drop: ['હાર્વેસ્ટ ડ્રોપ ઝડપથી ભરાઈ રહ્યું છે — સમય પૂરો થાય તે પહેલા બુક કરો!'],
    },
    marketLabel: 'માર્કેટ / હાટ બજારનું નામ *',
    marketPh: 'દા.ત., રવિવાર હાટ બજાર / ટાઉન માર્કેટ',
    stallLabel: 'સ્ટોલ નંબર અને સમય (વૈકલ્પિક)',
    stallPh: 'દા.ત., સ્ટોલ #૧૨ • સવારે ૭ થી ૧',
    captionLabel: 'ટૂંકું લાઈવ અપડેટ *',
    captionPh: 'દા.ત., આજે સવારે ઉતારેલી ૩૦ કિલો કેસર કેરી તૈયાર!',
    linkLabel: 'તમારો પાક જોડો (વૈકલ્પિક)',
    noCrop: 'કોઈ પાક જોડવો નથી (ફક્ત ફાર્મ પેજ)',
    addPhoto: 'ફોટો ઉમેરો (વૈકલ્પિક)',
    photoReady: 'ફોટો જોડાઈ ગયો',
    goLiveBtn: '૨૪ કલાક માટે લાઈવ મૂકો',
    posting: 'લાઈવ થઈ રહ્યું છે...',
    yourLive: 'તમારા હાલના લાઈવ અપડેટ્સ',
    marketErr: 'માર્કેટ અથવા હાટ બજારનું નામ લખો.',
    captionErr: 'ટૂંકું અપડેટ લખો.',
  },
  hi: {
    barTitle: 'लाइव 24 घंटे फ़ील्ड पल्स और हाट बाज़ार चेक-इन',
    barSub: 'सुबह की ताज़ी तुड़ाई की 1 फोटो डालें या आज के लोकल मार्केट स्टॉल की जानकारी दें।',
    activeCount: 'अभी लाइव',
    types: [
      { id: 'fresh_pick', label: 'ताज़ी तुड़ाई', icon: Sparkles },
      { id: 'market_day', label: 'फेयर डे / हाट बाज़ार', icon: Store },
      { id: 'harvest_drop', label: 'हार्वेस्ट ड्रॉप', icon: Flame },
    ],
    quickPicks: {
      fresh_pick: [
        'आज सुबह ही तोड़ी गई ताज़ी फसल — सीधे खेत से उपलब्ध!',
        'प्राकृतिक ताज़ी उपज तैयार है — आज के बैच के लिए ऑर्डर करें।',
      ],
      market_day: [
        'आज लोकल मार्केट में हैं! प्री-ऑर्डर करें और स्टॉल पर बिना लाइन के लें।',
        'मार्केट स्टॉल पर ताज़ा स्टॉक आ गया है — सीमित मात्रा!',
      ],
      harvest_drop: ['हार्वेस्ट ड्रॉप तेज़ी से भर रहा है — समय खत्म होने से पहले बुक करें!'],
    },
    marketLabel: 'मार्केट / हाट बाज़ार का नाम *',
    marketPh: 'जैसे, रविवार हाट बाज़ार / टाउन मार्केट',
    stallLabel: 'स्टॉल नंबर और समय (वैकल्पिक)',
    stallPh: 'जैसे, स्टॉल #12 • सुबह 7 से 1 बजे',
    captionLabel: 'संक्षिप्त लाइव अपडेट *',
    captionPh: 'जैसे, आज सुबह तोड़े गए 30 किलो ताज़े आम तैयार हैं!',
    linkLabel: 'अपनी सक्रिय फसल जोड़ें (वैकल्पिक)',
    noCrop: 'कोई फसल नहीं जोड़ें (केवल फार्म पेज)',
    addPhoto: 'फोटो जोड़ें (वैकल्पिक)',
    photoReady: 'फोटो तैयार है',
    goLiveBtn: '24 घंटे के लिए लाइव करें',
    posting: 'लाइव हो रहा है...',
    yourLive: 'आपके सक्रिय 24 घंटे के अपडेट',
    marketErr: 'कृपया मार्केट या हाट बाज़ार का नाम लिखें।',
    captionErr: 'कृपया संक्षिप्त अपडेट लिखें।',
  },
}

function compressPulseImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (event) => {
      const img = new Image()
      img.onload = () => {
        const scale = Math.min(1, 960 / img.width)
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
        canvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error('Compression failed'))),
          'image/jpeg',
          0.76
        )
      }
      img.onerror = () => reject(new Error('Invalid image file'))
      img.src = event.target.result
    }
    reader.onerror = () => reject(new Error('Could not read file'))
    reader.readAsDataURL(file)
  })
}

export default function PostPulseCard({ crops = [] }) {
  const { sessionUser, profile, lang, notify } = useApp()
  const L = COPY[lang] || COPY.en

  const [open, setOpen] = useState(false)
  const [pulseType, setPulseType] = useState('fresh_pick')
  const [caption, setCaption] = useState('')
  const [marketName, setMarketName] = useState('')
  const [stallInfo, setStallInfo] = useState('')
  const [cropId, setCropId] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [uploading, setUploading] = useState(false)
  const [posting, setPosting] = useState(false)
  const [error, setError] = useState('')
  const [myPulses, setMyPulses] = useState([])
  const [deletingId, setDeletingId] = useState(null)

  const loadMyPulses = useCallback(async () => {
    if (!sessionUser?.id) return
    const { data, error: fetchErr } = await supabase
      .from('field_pulses')
      .select('*')
      .eq('farmer_id', sessionUser.id)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })

    if (!fetchErr && Array.isArray(data)) setMyPulses(data)
  }, [sessionUser?.id])

  useEffect(() => {
    loadMyPulses()
  }, [loadMyPulses])

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !sessionUser?.id) return

    try {
      setUploading(true)
      const blob = await compressPulseImage(file)
      const filePath = `${sessionUser.id}/pulse-${Date.now()}.jpg`
      const { error: uploadErr } = await supabase.storage
        .from('crop-images')
        .upload(filePath, blob, { contentType: 'image/jpeg', upsert: false })

      if (uploadErr) throw uploadErr
      const { data } = supabase.storage.from('crop-images').getPublicUrl(filePath)
      setImageUrl(data.publicUrl)
      notify('Pulse photo ready!')
    } catch (err) {
      notify('Photo upload failed: ' + err.message, 'error')
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const cleanCaption = caption.trim()
    const cleanMarket = marketName.trim()
    const cleanStall = stallInfo.trim()

    if (pulseType === 'market_day' && cleanMarket.length < 2) {
      setError(L.marketErr)
      return
    }
    if (cleanCaption.length < 3) {
      setError(L.captionErr)
      return
    }

    setPosting(true)
    const { error: insertErr } = await supabase.from('field_pulses').insert([
      {
        farmer_id: sessionUser.id,
        farm_code: profile?.farm_code || null,
        farm_name: profile?.farm_name?.trim() || profile?.full_name || 'Verified Farm',
        village: profile?.farm_village || null,
        district: profile?.farm_district || null,
        latitude: profile?.farm_lat != null ? Number(profile.farm_lat) : null,
        longitude: profile?.farm_lon != null ? Number(profile.farm_lon) : null,
        crop_id: cropId || null,
        pulse_type: pulseType,
        caption: cleanCaption,
        image_url: imageUrl || null,
        market_name: pulseType === 'market_day' ? cleanMarket : null,
        stall_info: pulseType === 'market_day' && cleanStall ? cleanStall : null,
      },
    ])

    setPosting(false)
    if (insertErr) {
      setError(insertErr.message)
      notify(insertErr.message, 'error')
      return
    }

    setCaption('')
    setMarketName('')
    setStallInfo('')
    setCropId('')
    setImageUrl('')
    notify('Live for 24 hours on Home Fresh!')
    loadMyPulses()
  }

  const handleDelete = async (id) => {
    setDeletingId(id)
    const { error: delErr } = await supabase.from('field_pulses').delete().eq('id', id)
    setDeletingId(null)
    if (delErr) {
      notify(delErr.message, 'error')
      return
    }
    notify('Update removed.')
    loadMyPulses()
  }

  const approvedCrops = crops.filter((c) => c.approval_status === 'Approved')
  const quickSuggestions = L.quickPicks[pulseType] || []

  return (
    <section className="bg-white rounded-3xl border border-[#D96B27]/40 shadow-xs overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full p-4 sm:p-5 flex items-center justify-between gap-3 text-left hover:bg-[#FAF8F5] transition cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-2xl bg-[#D96B27] text-white flex items-center justify-center shrink-0">
            <Radio className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <div className="font-editorial text-base sm:text-lg font-extrabold text-[#163020] flex flex-wrap items-center gap-2">
              <span>{L.barTitle}</span>
              {myPulses.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[11px] font-extrabold">
                  {myPulses.length} {L.activeCount}
                </span>
              )}
            </div>
            <p className="text-xs text-[#526056] truncate">{L.barSub}</p>
          </div>
        </div>

        {open ? (
          <ChevronUp className="w-5 h-5 text-[#526056] shrink-0" />
        ) : (
          <ChevronDown className="w-5 h-5 text-[#D96B27] shrink-0" />
        )}
      </button>

      {open && (
        <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-[#E8E3DA] space-y-4">
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid grid-cols-3 gap-2">
              {L.types.map((item) => {
                const Icon = item.icon
                const active = pulseType === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setPulseType(item.id)
                      setError('')
                    }}
                    className={`min-h-11 px-2.5 py-2 rounded-2xl border-2 text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      active
                        ? item.id === 'market_day'
                          ? 'bg-[#D96B27] border-[#D96B27] text-white'
                          : 'bg-[#163020] border-[#163020] text-[#FAF8F5]'
                        : 'bg-[#FAF8F5] border-[#E8E3DA] text-[#163020] hover:border-[#163020]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                )
              })}
            </div>

            {pulseType === 'market_day' && (
              <div className="grid sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-orange-50/70 border border-[#D96B27]/35">
                <div>
                  <label className="block text-xs font-extrabold text-[#163020] mb-1">
                    {L.marketLabel}
                  </label>
                  <input
                    required
                    placeholder={L.marketPh}
                    value={marketName}
                    onChange={(e) => setMarketName(e.target.value)}
                    className="w-full min-h-11 px-3.5 bg-white border border-[#D8D2C5] rounded-xl text-sm text-[#163020] outline-none focus:border-[#163020]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#526056] mb-1">
                    {L.stallLabel}
                  </label>
                  <input
                    placeholder={L.stallPh}
                    value={stallInfo}
                    onChange={(e) => setStallInfo(e.target.value)}
                    className="w-full min-h-11 px-3.5 bg-white border border-[#D8D2C5] rounded-xl text-sm text-[#163020] outline-none focus:border-[#163020]"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-[#163020]">
                {L.captionLabel}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {quickSuggestions.map((text, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCaption(text)}
                    className="px-2.5 py-1 rounded-full bg-[#EFECE6] hover:bg-[#163020] hover:text-white text-[#163020] text-[11px] font-bold transition cursor-pointer text-left"
                  >
                    + {text}
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                required
                placeholder={L.captionPh}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-[#D8D2C5] rounded-xl text-sm text-[#163020] outline-none focus:border-[#163020]"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3 items-end">
              <div>
                <label className="block text-xs font-bold text-[#526056] mb-1">
                  {L.linkLabel}
                </label>
                <select
                  value={cropId}
                  onChange={(e) => setCropId(e.target.value)}
                  className="w-full min-h-11 px-3 bg-white border border-[#D8D2C5] rounded-xl text-xs font-bold text-[#163020] outline-none"
                >
                  <option value="">{L.noCrop}</option>
                  {approvedCrops.map((c) => (
                    <option key={c.id} value={c.id}>
                      {getLocalizedCropName(c, lang)} (₹{c.price_per_kg}/kg)
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2.5">
                <label className="flex-1 min-h-11 px-4 rounded-xl bg-[#FAF8F5] hover:bg-[#EFECE6] border border-dashed border-[#D8D2C5] text-[#163020] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer">
                  {uploading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Camera className="w-4 h-4 text-[#D96B27]" />
                  )}
                  <span>{imageUrl ? L.photoReady : L.addPhoto}</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handlePhotoChange}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>

                {imageUrl && (
                  <img
                    src={imageUrl}
                    alt="Pulse preview"
                    className="w-11 h-11 rounded-xl object-cover border border-[#E8E3DA] shrink-0"
                  />
                )}
              </div>
            </div>

            {error && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={posting || uploading}
              className="w-full min-h-12 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {posting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {L.posting}
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  {L.goLiveBtn}
                </>
              )}
            </button>
          </form>

          {myPulses.length > 0 && (
            <div className="pt-3 border-t border-[#E8E3DA] space-y-2">
              <div className="text-xs font-extrabold text-[#163020]">
                {L.yourLive} ({myPulses.length})
              </div>
              {myPulses.map((p) => (
                <div
                  key={p.id}
                  className="p-3 rounded-2xl bg-[#FAF8F5] border border-[#E8E3DA] flex items-center justify-between gap-2.5"
                >
                  <div className="text-xs font-extrabold text-[#163020] flex items-center gap-1.5 min-w-0">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span className="truncate">
                      {p.market_name ? `${p.market_name}: ` : ''}
                      {p.caption}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={deletingId === p.id}
                    onClick={() => handleDelete(p.id)}
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    {deletingId === p.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  )
}