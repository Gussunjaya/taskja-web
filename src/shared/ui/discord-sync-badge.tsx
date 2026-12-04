import { Bot } from 'lucide-react'
import { useEffect, useReducer } from 'react'
import { FRESH_SYNC_WINDOW_MS, isFreshFromDiscord } from '@/shared/lib/fresh-sync'
import { Badge } from './badge'

/**
 * Short-lived flag on a row taskja-bot just wrote.
 *
 * Renders nothing for web-originated rows, and one timeout clears it the moment
 * the freshness window closes — no per-row interval, so a long list stays cheap.
 */
export function DiscordSyncBadge({ origin, updatedAt }: { origin: string; updatedAt: string }) {
  const [, tick] = useReducer((count: number) => count + 1, 0)

  useEffect(() => {
    if (origin !== 'discord') return

    const remaining = Date.parse(updatedAt) + FRESH_SYNC_WINDOW_MS - Date.now()
    if (!Number.isFinite(remaining) || remaining <= 0) return

    const timer = window.setTimeout(tick, remaining)
    return () => window.clearTimeout(timer)
  }, [origin, updatedAt])

  if (!isFreshFromDiscord(origin, updatedAt, new Date())) return null

  return (
    <Badge variant="primary">
      <Bot aria-hidden="true" className="size-3" />
      Baru dari Discord
    </Badge>
  )
}