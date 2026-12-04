/**
 * Owner check for the Discord status card. This is UI gating only — the real
 * boundary is `firestore.rules`, which denies every write to `meta/discordSync`
 * regardless of who asks.
 */
export function isOwner(uid: string | null | undefined): boolean {
  const ownerUid = import.meta.env.VITE_OWNER_UID?.trim()
  return Boolean(ownerUid) && uid === ownerUid
}