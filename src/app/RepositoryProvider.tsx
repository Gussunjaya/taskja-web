import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { ProfileThemeSync } from '@/features/settings/ProfileThemeSync'
import { RepositoryBundleContext } from '@/shared/repositories/context'
import {
  getFirestoreBundle,
  releaseOtherFirestoreBundles,
  type FirestoreRepositoryBundle,
} from '@/shared/repositories/firestore-repo'
import { RouteFallback } from '@/shared/ui/route-fallback'
import { requireFirebaseServices } from './firebase'

/**
 * Exposes the signed-in user's live Firestore bundle to every hook below it.
 *
 * The bundle is cached per uid (see `getFirestoreBundle`), so React StrictMode's
 * mount/unmount/re-mount reuses the same listener set instead of leaking a second
 * one. Only bundles for *other* uids are torn down here.
 */
export function RepositoryProvider({ uid, children }: { uid: string; children: ReactNode }) {
  const [bundle] = useState<FirestoreRepositoryBundle>(() =>
    getFirestoreBundle(requireFirebaseServices().db, uid),
  )

  useEffect(() => {
    if (!uid) {
      releaseOtherFirestoreBundles('__LOGOUT__')
      return
    }
    releaseOtherFirestoreBundles(uid)
  }, [uid])

  const ready = useSyncExternalStore(bundle.ready.subscribe, bundle.ready.getSnapshot, () => true)

  if (!ready) {
    return (
      <div className="mx-auto w-full max-w-[1180px] px-4 pb-14 pt-6 sm:px-6 lg:px-8 lg:pt-8">
        <RouteFallback />
      </div>
    )
  }

  return (
    <RepositoryBundleContext.Provider value={bundle}>
      <ProfileThemeSync />
      {children}
    </RepositoryBundleContext.Provider>
  )
}