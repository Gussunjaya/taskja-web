/** The only two writers that can touch a Taskja document. */
export type SyncOrigin = 'web' | 'discord'

/**
 * taskja-bot notifies Discord for web writes only, so this predicate is the
 * anti-loop guard shared by both sides of the sync. Web never notifies anything.
 */
export function shouldNotifyBot(origin: SyncOrigin | null | undefined): boolean {
  return origin === 'web'
}

export type WebStamped = {
  origin: 'web'
  updatedAt: string
}

/**
 * Stamp a client write with `origin: "web"` and a fresh `updatedAt`.
 *
 * The spread happens last on purpose: a payload copied from Firestore cannot
 * smuggle an old timestamp or a `"discord"` origin into a client write. Claiming
 * `"discord"` is refused outright because that tag belongs to the Admin SDK.
 */
export function withWebOrigin<T extends Record<string, unknown>>(
  payload: T,
  now: Date = new Date(),
): Omit<T, 'origin' | 'updatedAt'> & WebStamped {
  if (payload.origin === 'discord') {
    throw new Error('A web write cannot claim origin "discord"')
  }

  return { ...payload, origin: 'web', updatedAt: now.toISOString() }
}
