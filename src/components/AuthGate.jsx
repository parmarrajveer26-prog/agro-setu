import { useState } from 'react'
import { supabase } from '../supabaseClient'

export default function AuthGate() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleGoogleLogin = async () => {
    setLoading(true)
    setError('')
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/`,
        queryParams: { prompt: 'select_account' },
      },
    })
    if (err) {
      setError(err.message)
      setLoading(false)
    }
  }

  return (
    <div
      style={{
        maxWidth: '400px',
        margin: '40px auto',
        padding: '32px 24px',
        background: '#FFFFFF',
        borderRadius: '20px',
        border: '1px solid #E8E3DA',
        boxShadow: '0 12px 32px rgba(22, 48, 32, 0.08)',
        textAlign: 'center',
      }}
    >
      <h2 style={{ margin: '0 0 8px', color: '#163020', fontSize: '24px' }}>
        Welcome to Agro Setu
      </h2>
      <p style={{ margin: '0 0 24px', color: '#526056', fontSize: '14px' }}>
        Sign in once with Google. You stay logged in automatically on this device.
      </p>

      <button
        type="button"
        onClick={handleGoogleLogin}
        disabled={loading}
        style={{
          width: '100%',
          minHeight: '52px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          background: '#163020',
          color: '#FFFFFF',
          border: 'none',
          borderRadius: '14px',
          fontWeight: 600,
          fontSize: '16px',
          cursor: loading ? 'not-allowed' : 'pointer',
        }}
      >
        {loading ? 'Opening Google...' : 'Continue with Google'}
      </button>

      {error && (
        <p style={{ color: '#B91C1C', fontSize: '13px', marginTop: '14px' }}>
          {error}
        </p>
      )}
    </div>
  )
}