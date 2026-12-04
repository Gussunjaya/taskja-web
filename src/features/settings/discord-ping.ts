/**
 * Seam for the owner-only test notification. Phase 3 simulates the round-trip so
 * the button is reviewable; Phase 4 replaces the body with a write to
 * `users/{uid}/meta/outboundPing`, which taskja-bot watches and echoes to the channel.
 */
export type DiscordPingResult = { requestId: string; preview: boolean }

export async function sendDiscordTestPing(): Promise<DiscordPingResult> {
  const requestId = globalThis.crypto.randomUUID()
  await new Promise((resolve) => setTimeout(resolve, 600))
  return { requestId, preview: true }
}
