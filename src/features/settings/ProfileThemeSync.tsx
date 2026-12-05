import { useEffect, useRef } from 'react'
import { useUiStore } from '@/shared/store/use-ui-store'
import { useProfile } from './use-profile'

/**
 * Mirrors the browser's theme preference into `users/{uid}.theme`.
 *
 * The UI store (localStorage) stays the source of truth for what is rendered —
 * it is read before first paint and must never wait on the network. Firestore
 * only receives the value so the documented contract is not a lie: the field is
 * written on sign-in when it disagrees, and again whenever the user picks a
 * theme. A failed write leaves both the UI and the stored preference untouched;
 * `attempted` stops the optimistic rollback from retrying in a loop.
 */
export function ProfileThemeSync() {
  const theme = useUiStore((state) => state.theme)
  const { profile, saveProfile } = useProfile()
  const attempted = useRef<string | null>(null)

  useEffect(() => {
    if (!profile || profile.theme === theme) {
      attempted.current = null
      return
    }

    if (attempted.current === theme) return
    attempted.current = theme

    void saveProfile({ theme }).catch(() => undefined)
  }, [profile, theme, saveProfile])

  return null
}
