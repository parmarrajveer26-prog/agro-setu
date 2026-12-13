import { useState } from 'react'
import { supabase } from '../supabaseClient'
import { useApp } from '../context/AppContext'
import { X, Sprout } from 'lucide-react'

export default function AuthModal() {
  const { showAuthModal, setShowAuthModal, t, notify } = useApp()
  const [mode, setMode] = useState('login')
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    farmName: '',
    role: 'consumer',
    email: '',
    password: '',
  })

  if (!showAuthModal) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)

    if (mode === 'signup') {
      const { error } = await supabase.auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: {
          data: {
            full_name: form.fullName.trim() || 'Agro Setu User',
            phone: form.phone.trim(),
            role: form.role,
            farm_name: form.role === 'farmer' ? form.farmName.trim() : '',
          },
        },
      })

      setSubmitting(false)
      if (error) {
        notify(error.message, 'error')
        return
      }
      notify('Welcome to Agro Setu! Your account is ready.')
      setShowAuthModal(false)
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: form.email.trim(),
        password: form.password,
      })

      setSubmitting(false)
      if (error) {
        notify(error.message, 'error')
        return
      }
      notify('Logged in successfully!')
      setShowAuthModal(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl relative">
        <button
          onClick={() => setShowAuthModal(false)}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 text-emerald-700 font-bold text-xs uppercase tracking-wider">
          <Sprout className="w-4 h-4" />
          Agro Setu Account
        </div>
        <h3 className="text-xl font-extrabold text-slate-900 mt-1">
          {mode === 'login' ? t.authLoginTitle : t.authSignupTitle}
        </h3>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {mode === 'signup' && (
            <>
              <input
                required
                placeholder={t.yourName}
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
              />
              <input
                required
                placeholder={t.yourPhone}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
              />
              <div>
                <label className="text-xs font-bold text-slate-600">
                  {t.accountRole}
                </label>
                <div className="grid grid-cols-2 gap-2 mt-1">
                  {[
                    { id: 'consumer', label: t.roleConsumer },
                    { id: 'farmer', label: t.roleFarmer },
                  ].map((r) => (
                    <button
                      type="button"
                      key={r.id}
                      onClick={() => setForm({ ...form, role: r.id })}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        form.role === r.id
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
              {form.role === 'farmer' && (
                <input
                  placeholder="Farm / Orchard Name (e.g., Parmar Organic Farm)"
                  value={form.farmName}
                  onChange={(e) => setForm({ ...form, farmName: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
                />
              )}
            </>
          )}

          <input
            required
            type="email"
            placeholder={t.email}
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
          />
          <input
            required
            type="password"
            minLength={6}
            placeholder={t.password}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm"
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer disabled:opacity-60"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
              ? t.login
              : t.authSignupTitle}
          </button>
        </form>

        <button
          onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
          className="w-full mt-4 text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
        >
          {mode === 'login' ? t.switchToSignup : t.switchToLogin}
        </button>
      </div>
    </div>
  )
}