import { create } from 'zustand'
import { persist } from 'zustand/middleware'

type SessionState = {
  /** Phase 3 has no auth provider, so the settings card assumes a signed-in owner. */
  signedIn: boolean
  signIn: () => void
  signOut: () => void
}

/**
 * Phase 3 stand-in for Firebase Auth.
 *
 * Only the settings profile card reads it, to show the signed-in vs signed-out
 * state. Phase 4 replaces this module with the real Google provider — the swap
 * stays local because nothing else imports it.
 */
export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      signedIn: true,
      signIn: () => set({ signedIn: true }),
      signOut: () => set({ signedIn: false }),
    }),
    { name: 'taskja-session', version: 1 },
  ),
)
