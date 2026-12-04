import { useEffect, useState } from 'react'

/**
 * Ticking clock for WITA-facing copy. Local only — no network, and the interval
 * is cleared on unmount so nothing survives a route change.
 */
export function useNow(intervalMs = 30_000): Date {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), intervalMs)
    return () => window.clearInterval(timer)
  }, [intervalMs])

  return now
}
