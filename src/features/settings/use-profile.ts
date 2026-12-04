import { useMemo, useSyncExternalStore } from 'react'
import { getRepositories } from '@/shared/repositories'
import type { Profile } from '@/shared/repositories/profile-schema'
import type { ProfileRepository } from '@/shared/repositories/types'
import { useRepositoryBundle } from '@/shared/repositories/use-repositories'

export type ProfileController = {
  /** `null` until a profile row exists; the UI renders a neutral empty state. */
  profile: Profile | null
  saveProfile: ProfileRepository['saveProfile']
}

/**
 * The only way the settings UI reads and writes the owner profile.
 *
 * Mirrors `useTasks`: `useSyncExternalStore` keeps the snapshot referentially
 * stable, and mutations come straight from the repository (which owns the
 * optimistic-then-rollback behaviour). Phase 4 swaps the repository, not this.
 */
export function useProfile(repository?: ProfileRepository): ProfileController {
  const bundle = useRepositoryBundle()
  const active = repository ?? bundle?.profile ?? getRepositories().profile
  const profile = useSyncExternalStore(active.subscribe, active.getSnapshot, active.getSnapshot)

  return useMemo(() => ({ profile, saveProfile: active.saveProfile }), [profile, active])
}
