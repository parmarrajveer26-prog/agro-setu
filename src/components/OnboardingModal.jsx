import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useApp } from '../context/AppContext'
import { cleanPhone, isValidPhone } from '../utils/geo'
import {
  ShoppingBag,
  Sprout,
  Building2,
  Loader2,
  ShieldCheck,
} from 'lucide-react'

const ADMIN_EMAIL = 'parmar.rajveer26@gmail.com'

const COPY = {
  en: {
    badge: 'One-Time Setup',
    title: 'Welcome to Agro Setu',
    sub: 'Choose how you will use Agro Setu. You only complete this once.',
    roles: [
      {
        id: 'consumer',
        title: 'Household Buyer',
        desc: 'Buy fresh produce daily from nearby local farms',
        icon: ShoppingBag,
      },
      {
        id: 'farmer',
        title: 'Local Farmer (Seller)',
        desc: 'Get a Farm ID and sell fresh or bulk harvests directly',
        icon: Sprout,
      },
      {
        id: 'big_buyer',
        title: 'Big Buyer (Bulk Trade)',
        desc: 'Bid on wholesale lots in kg, Man, or Quintal directly',
        icon: Building2,
      },
    ],
    farmLabel: 'Farm / Kisan Name',
    farmPlaceholder: 'e.g., Parmar Natural Farm',
    bizLabel: 'Business / Shop Name',
    bizPlaceholder: 'e.g., Patel Fresh Mart',
    phoneLabel: '10-Digit Mobile / WhatsApp (One account per number)',
    phonePlaceholder: '9876543210',
    phoneErr: 'Please enter a valid 10-digit mobile number.',
    nameErr: 'Please enter your farm or business name.',
    saving: 'Saving Setup...',
    saveBtn: 'Save & Continue',
  },
  gu: {
    badge: 'ફક્ત એકવાર સેટઅપ',
    title: 'એગ્રો સેતુમાં સ્વાગત છે',
    sub: 'તમે એગ્રો સેતુનો ઉપયોગ કેવી રીતે કરશો તે પસંદ કરો.',
    roles: [
      {
        id: 'consumer',
        title: 'ઘરેલુ ગ્રાહક',
        desc: 'નજીકના ખેતરોમાંથી રોજ તાજું શાકભાજી અને ફળ ખરીદો',
        icon: ShoppingBag,
      },
      {
        id: 'farmer',
        title: 'ખેડૂત (વેચનાર)',
        desc: 'કાયમી ફાર્મ ID મેળવો અને પાક સીધો વેચો',
        icon: Sprout,
      },
      {
        id: 'big_buyer',
        title: 'જથ્થાબંધ વેપારી (Bulk Buyer)',
        desc: 'ખેતરથી સીધા મણ અને ક્વિન્ટલમાં જથ્થાબંધ ખરીદી કરો',
        icon: Building2,
      },
    ],
    farmLabel: 'ખેતર / ખેડૂતનું નામ',
    farmPlaceholder: 'દા.ત., પરમાર નેચરલ ફાર્મ',
    bizLabel: 'દુકાન / વેપારનું નામ',
    bizPlaceholder: 'દા.ત., પટેલ ફ્રેશ માર્ટ',
    phoneLabel: '૧૦ અંકનો મોબાઈલ / WhatsApp નંબર',
    phonePlaceholder: '9876543210',
    phoneErr: 'કૃપા કરીને સાચો ૧૦ અંકનો મોબાઈલ નંબર દાખલ કરો.',
    nameErr: 'કૃપા કરીને ખેતર અથવા દુકાનનું નામ દાખલ કરો.',
    saving: 'સેવ થઈ રહ્યું છે...',
    saveBtn: 'સેવ કરો અને આગળ વધો',
  },
  hi: {
    badge: 'केवल एक बार सेटअप',
    title: 'एग्रो सेतु में स्वागत है',
    sub: 'चुनें कि आप एग्रो सेतु का उपयोग कैसे करेंगे।',
    roles: [
      {
        id: 'consumer',
        title: 'घरेलू खरीदार',
        desc: 'नज़दीकी खेतों से रोज़ाना ताज़ी फसल खरीदें',
        icon: ShoppingBag,
      },
      {
        id: 'farmer',
        title: 'किसान (विक्रेता)',
        desc: 'स्थायी फार्म ID पाएं और अपनी फसल सीधे बेचें',
        icon: Sprout,
      },
      {
        id: 'big_buyer',
        title: 'थोक खरीदार (Bulk Trade)',
        desc: 'खेतों से सीधे मन और क्विंटल में थोक बोली लगाएं',
        icon: Building2,
      },
    ],
    farmLabel: 'फार्म / किसान का नाम',
    farmPlaceholder: 'जैसे, परमार नेचुरल फार्म',
    bizLabel: 'दुकान / व्यवसाय का नाम',
    bizPlaceholder: 'जैसे, पटेल फ्रेश मार्ट',
    phoneLabel: '10 अंकों का मोबाइल / WhatsApp नंबर',
    phonePlaceholder: '9876543210',
    phoneErr: 'कृपया सही 10 अंकों का मोबाइल नंबर दर्ज करें।',
    nameErr: 'कृपया फार्म या व्यवसाय का नाम दर्ज करें।',
    saving: 'सेव हो रहा है...',
    saveBtn: 'सेव करें और आगे बढ़ें',
  },
}

export default function OnboardingModal() {
  const { lang, refreshProfile, fetchAllData, notify } = useApp()
  const L = COPY[lang] || COPY.en

  const [user, setUser] = useState(null)
  const [open, setOpen] = useState(false)
  const [role, setRole] = useState('consumer')
  const [phone, setPhone] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function checkUserProfile(currentUser) {
      if (!currentUser) {
        if (active) {
          setUser(null)
          setOpen(false)
        }
        return
      }

      if (active) setUser(currentUser)

      const { data, error: fetchErr } = await supabase
        .from('profiles')
        .select('role, phone')
        .eq('id', currentUser.id)
        .maybeSingle()

      if (active && (fetchErr || !data || !data.phone)) {
        setOpen(true)
      } else if (active) {
        setOpen(false)
      }
    }

    supabase.auth.getSession().then(({ data }) => {
      checkUserProfile(data?.session?.user ?? null)
    })

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        checkUserProfile(session?.user ?? null)
      }
    )

    return () => {
      active = false
      listener?.subscription?.unsubscribe()
    }
  }, [])

  if (!open || !user) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const cleanedPhone = cleanPhone(phone)
    const trimmedBiz = businessName.trim()

    if ((role === 'farmer' || role === 'big_buyer') && trimmedBiz.length < 2) {
      setError(L.nameErr)
      return
    }
    if (!isValidPhone(cleanedPhone)) {
      setError(L.phoneErr)
      return
    }

    setSaving(true)
    const isAdminEmail =
      (user.email || '').trim().toLowerCase() === ADMIN_EMAIL
    const finalRole = isAdminEmail ? 'admin' : role

    const { error: upsertErr } = await supabase.from('profiles').upsert(
      {
        id: user.id,
        email: (user.email || '').trim().toLowerCase(),
        full_name:
          user.user_metadata?.full_name || user.user_metadata?.name || '',
        role: finalRole,
        business_name: trimmedBiz || null,
        farm_name:
          finalRole === 'farmer' || finalRole === 'admin'
            ? trimmedBiz || null
            : null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    )

    if (upsertErr) {
      setError(upsertErr.message)
      setSaving(false)
      return
    }

    const { data: phoneRes, error: phoneErr } = await supabase.rpc(
      'save_unique_phone',
      { p_phone: cleanedPhone }
    )

    if (phoneErr || !phoneRes?.ok) {
      setError(
        phoneErr?.message ||
          phoneRes?.error ||
          'This mobile number could not be saved.'
      )
      setSaving(false)
      return
    }

    await refreshProfile()
    await fetchAllData()
    setSaving(false)
    setOpen(false)
    notify('Profile setup complete!')
  }

  return (
    <div className="fixed inset-0 z-50 h-[100dvh] bg-[#163020]/65 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md max-h-[92dvh] overflow-y-auto overscroll-contain bg-[#FAF8F5] rounded-3xl border border-[#E8E3DA] p-6 shadow-2xl space-y-4"
      >
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EFECE6] text-[#D96B27] text-[11px] font-extrabold uppercase tracking-wide">
            <ShieldCheck className="w-3.5 h-3.5" />
            {L.badge}
          </span>
          <h2 className="font-editorial text-2xl font-extrabold text-[#163020]">
            {L.title}
          </h2>
          <p className="text-xs text-[#526056]">{L.sub}</p>
        </div>

        <div className="space-y-2.5">
          {L.roles.map((item) => {
            const Icon = item.icon
            const selected = role === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setRole(item.id)}
                className={`w-full text-left p-3.5 rounded-2xl border-2 flex items-center gap-3 transition cursor-pointer ${
                  selected
                    ? 'bg-[#163020] border-[#163020] text-[#FAF8F5] shadow-xs'
                    : 'bg-white border-[#E8E3DA] text-[#163020] hover:border-[#163020]'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    selected
                      ? 'bg-[#D96B27] text-white'
                      : 'bg-[#EFECE6] text-[#163020]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-extrabold text-sm">{item.title}</div>
                  <div
                    className={`text-xs ${
                      selected ? 'text-[#D8E2DC]' : 'text-[#526056]'
                    }`}
                  >
                    {item.desc}
                  </div>
                </div>
              </button>
            )
          })}
        </div>

        {(role === 'farmer' || role === 'big_buyer') && (
          <div>
            <label className="block text-xs font-bold text-[#163020] mb-1">
              {role === 'farmer' ? L.farmLabel : L.bizLabel} *
            </label>
            <input
              type="text"
              required
              placeholder={
                role === 'farmer' ? L.farmPlaceholder : L.bizPlaceholder
              }
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="w-full min-h-11 px-3.5 rounded-xl bg-white border border-[#D8D2C5] text-sm text-[#163020] outline-none focus:border-[#163020]"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-[#163020] mb-1">
            {L.phoneLabel} *
          </label>
          <input
            type="tel"
            inputMode="numeric"
            maxLength={10}
            required
            placeholder={L.phonePlaceholder}
            value={phone}
            onChange={(e) => setPhone(cleanPhone(e.target.value))}
            className="w-full min-h-11 px-3.5 rounded-xl bg-white border border-[#D8D2C5] text-sm text-[#163020] outline-none focus:border-[#163020]"
          />
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-bold">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full min-h-12 rounded-xl bg-[#D96B27] hover:bg-[#c25d1f] text-white font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          {saving ? L.saving : L.saveBtn}
        </button>
      </form>
    </div>
  )
}