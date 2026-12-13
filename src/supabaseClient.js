import { createClient } from '@supabase/supabase-js'

const rawUrl = (import.meta.env.VITE_SUPABASE_URL || '')
  .trim()
  .replace(/^["']|["']$/g, '')

const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '')
  .trim()
  .replace(/^["']|["']$/g, '')

const supabaseUrl = rawUrl.startsWith('http')
  ? rawUrl
  : 'https://zwciohqjnqweyhhvykvi.supabase.co'

const supabaseAnonKey =
  rawKey || 'sb_publishable_fO6lh_Sb97Z70D4sTXJhrg_pMI0w-Oh'

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storageKey: 'agro-setu-auth-v3',
  },
})