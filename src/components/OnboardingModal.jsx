import { useEffect, useState } from 'react'
import { useApp } from '../context/AppContext'
import { supabase } from '../supabaseClient'
import { ShoppingBag, Sprout, Building2 } from 'lucide-react'

const ROLES = [
  {
    id: 'consumer',
    title: 'Household Buyer',
    desc: 'Buy fresh produce daily from nearby local farms',
    icon: ShoppingBag,
  },
  {
    id: 'farmer',
    title: 'Local Farmer (Seller)',
    desc: 'List your harvests for local families & bulk buyers',
    icon: Sprout,
  },
  {
    id: 'big_buyer',
    title: 'Big Buyer (Bulk Trade)',
    desc: 'Buy wholesale lots directly from farms',
    icon: Building2,
  },
]

export default function OnboardingModal() {
  const { sessionUser, isAdmin, fetchAllData } = useApp()
  const [open, setOpen] = useState(false)
  const [role, setRole] = useState('consumer')
  const [phone, setPhone] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!sessionUser) {
      setOpen(false)
      return
    }

    let active = true
    async function checkProfile() {
      const { data } = await supabase
        .from('profiles')
        .select('role, phone')
        .eq('id', sessionUser.id)
        .maybeSingle()

      // Show popup ONLY if this user hasn't saved their phone/role yet
      if (active && (!data || !data.phone)) {
        setOpen(true)
      }
    }

    checkProfile()
    return () => {
      active = false
    }
  }, [sessionUser])

  if (!open || !sessionUser) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')

    // 1. Save & lock unique mobile number (blocks duplicate numbers)
    const { data: phoneRes, error: phoneErr } = await supabase.rpc(
      'save_unique_phone',
      { p_phone: phone }
    )

    if (phoneErr || !phoneRes?.ok) {
      setError(phoneErr?.message || phoneRes?.error || 'Could not save mobile number.')
      setSaving(false)
      return
    }

    // 2. Save selected role (keep admin role protected if this is your admin account)
    const updatePayload = {
      business_name: businessName.trim() || null,
      updated_at: new Date().toISOString(),
    }
    if (!isAdmin) {
      updatePayload.role = role
    }

    const { error: profileErr } = await supabase
      .from('profiles')
      .update(updatePayload)
      .eq('id', sessionUser.id)

    if (profileErr) {
      setError(profileErr.message)
      setSaving(false)
      return
    }

    setSaving(false)
    setOpen(false)
    fetchAllData?.()
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-[#FAF8F5] rounded-3xl border border-[#E8E3DA] p-6 shadow-2xl space-y-4"
      >
        <div>
          <h2 className="text-xl font-extrabold text-[#163020]">
            Complete Your One-Time Setup
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Tell us how you will use Agro Setu. You only do this once.
          </p>
        </div>

        {/* Role Selector */}
        <div className="space-y-2.5">
          {ROLES.map((item) => {
            const Icon = item.icon
            const selected = role === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setRole(item.id)}
                className={`w-full text-left p-3.5 rounded-2xl border flex items-center gap-3 transition cursor-pointer ${
                  selected
                    ? 'bg-emerald-50 border-[#163020] ring-1 ring-[#163020]'
                    : 'bg-white border-[#E8E3DA] hover:border-slate-300'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    selected
                      ? 'bg-[#163020] text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-sm text-[#163020]">
                    {item.title}
                  </div>
                  <div className="text-xs text-slate-500">{item.desc}</div>
                </div>
              </button>
            )
          })}
        </div>

        {/* Optional Farm / Business Name */}
        {(role === 'farmer' || role === 'big_buyer') && (
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {role === 'farmer' ? 'Farm Name' : 'Business / Shop Name'}
            </label>
            <input
              type="text"
              required
              placeholder={
                role === 'farmer'
                  ? 'e.g. Parmar Organic Farm'
                  : 'e.g. Patel Fresh Mart'
              }
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="w-full min-h-11 px-3.5 rounded-xl bg-white border border-[#D8D2C5] text-sm"
            />
          </div>
        )}

        {/* Unique Mobile Number Lock */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Mobile Number (One account per number)
          </label>
          <input
            type="tel"
            required
            placeholder="e.g. 9876543210"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full min-h-11 px-3.5 rounded-xl bg-white border border-[#D8D2C5] text-sm"
          />
        </div>

        {error && (
          <p className="text-xs text-rose-600 font-semibold">{error}</p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full min-h-12 rounded-xl bg-[#163020] hover:bg-emerald-950 text-white font-bold text-sm cursor-pointer disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save & Continue'}
        </button>
      </form>
    </div>
  )
}