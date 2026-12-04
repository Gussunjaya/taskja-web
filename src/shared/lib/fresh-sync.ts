/**
 * A record written by taskja-bot is worth flagging for one minute only. Longer
 * than that and every Discord-originated row would wear the badge forever.
 */
export const FRESH_SYNC_WINDOW_MS = 60_000

export function isFreshFromDiscord(origin: string, updatedAt: string, now: Date): boolean {
  if (origin !== 'discord') return false

  const stamp = Date.parse(updatedAt)
  if (!Number.isFinite(stamp)) return false

  const age = now.getTime() - stamp
  return age >= 0 && age <= FRESH_SYNC_WINDOW_MS
}