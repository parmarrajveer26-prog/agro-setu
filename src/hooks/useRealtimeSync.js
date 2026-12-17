import { useEffect, useRef } from 'react'
import { supabase } from '../supabaseClient'

export function useRealtimeSync(onSync) {
  const syncRef = useRef(onSync)
  const timerRef = useRef(null)

  useEffect(() => {
    syncRef.current = onSync
  }, [onSync])

  useEffect(() => {
    const scheduleSync = () => {
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => {
        syncRef.current?.()
      }, 350)
    }

    const channel = supabase
      .channel('agro-setu-live-marketplace')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'crops' },
        scheduleSync
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        scheduleSync
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'bulk_offers' },
        scheduleSync
      )
      .subscribe()

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
      supabase.removeChannel(channel)
    }
  }, [])
}