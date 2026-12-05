import {
  GoogleAuthProvider,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as signOutOfFirebase,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  type User,
} from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { firebaseConfigError, getFirebaseServices, requireFirebaseServices } from './firebase'
import { AuthContext, type AuthUser, type AuthStatus } from '@/features/auth/auth-context'
import { bootstrapProfile } from '@/features/auth/bootstrap-profile'
import { useToastStore } from '@/shared/store/use-toast-store'

/** Popup cannot work here — retry as a full-page redirect instead. */
const REDIRECT_FALLBACK_CODES = new Set([
  'auth/popup-blocked',
  'auth/operation-not-supported-in-this-environment',
  'auth/web-storage-unsupported',
])

const services = getFirebaseServices()

function errorCode(error: unknown): string | null {
  if (typeof error !== 'object' || error === null) return null
  const code = (error as { code?: unknown }).code
  return typeof code === 'string' ? code : null
}

function describeError(fallback: string, error: unknown): string {
  const code = errorCode(error)
  const message = error instanceof Error ? error.message : ''
  return [fallback, code ?? message].filter(Boolean).join(' — ')
}

function reportError(title: string, error: unknown): void {
  useToastStore.getState().notify({
    title,
    description: describeError('Coba lagi sebentar lagi.', error),
    tone: 'danger',
  })
}

function toAuthUser(user: User): AuthUser {
  return {
    uid: user.uid,
    displayName: user.displayName,
    email: user.email,
    photoURL: user.photoURL,
  }
}

type SessionState = { status: AuthStatus; user: AuthUser | null }

/**
 * Owns the Firebase Auth session and the first-sign-in profile bootstrap.
 *
 * The Google popup is the primary path; a blocked or unsupported popup silently
 * becomes `signInWithRedirect`, whose result is picked up by `getRedirectResult`
 * on the next load.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionState>(() => ({
    status: services === null ? 'signed-out' : 'loading',
    user: null,
  }))

  useEffect(() => {
    if (services === null) return

    const unsubscribe = onAuthStateChanged(
      services.auth,
      (user) => {
        setSession({ status: user ? 'signed-in' : 'signed-out', user: user ? toAuthUser(user) : null })
      },
      (error) => {
        setSession({ status: 'signed-out', user: null })
        reportError('Sesi gagal dimuat', error)
      },
    )

    return unsubscribe
  }, [])

  useEffect(() => {
    if (services === null) return

    getRedirectResult(services.auth).catch((error: unknown) => {
      reportError('Masuk dengan Google gagal', error)
    })
  }, [])

  const user = session.user
  const [welcomedUid, setWelcomedUid] = useState<string | null>(null)

  useEffect(() => {
    if (services === null || user === null) return

    bootstrapProfile(services.db, user)
      .then(async () => {
        if (welcomedUid === user.uid) return
        setWelcomedUid(user.uid)

        const profileRef = doc(services.db, 'users', user.uid)
        const snap = await getDoc(profileRef)
        const data = snap.data()
        const createdAt = data?.createdAt ? new Date(data.createdAt).getTime() : Date.now()
        const isNew = Date.now() - createdAt < 10000

        const name = user.displayName || user.email?.split('@')[0] || 'Sobat'
        useToastStore.getState().notify({
          title: isNew ? 'Selamat bergabung di Taskja!' : `Selamat datang kembali, ${name}!`,
          description: isNew ? 'Akun baru berhasil diinisialisasi.' : 'Senang melihatmu kembali.',
          tone: 'success',
        })
      })
      .catch((error: unknown) => {
        reportError('Profil gagal disiapkan', error)
      })
  }, [user, welcomedUid])

  const signIn = useCallback(async () => {
    const { auth } = requireFirebaseServices()
    const provider = new GoogleAuthProvider()

    try {
      await signInWithPopup(auth, provider)
    } catch (error) {
      const code = errorCode(error)
      if (code !== null && REDIRECT_FALLBACK_CODES.has(code)) {
        await signInWithRedirect(auth, provider)
        return
      }

      throw error
    }
  }, [])

  const signOut = useCallback(async () => {
    const { auth } = requireFirebaseServices()
    await signOutOfFirebase(auth)
  }, [])

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const { auth } = requireFirebaseServices()
    await signInWithEmailAndPassword(auth, email, password)
  }, [])

  const signUpWithEmail = useCallback(async (email: string, password: string, name: string) => {
    const { auth } = requireFirebaseServices()
    const result = await createUserWithEmailAndPassword(auth, email, password)
    await updateProfile(result.user, { displayName: name })
  }, [])

  const resetPassword = useCallback(async (email: string) => {
    const { auth } = requireFirebaseServices()
    await sendPasswordResetEmail(auth, email)
  }, [])

  const value = useMemo(
    () => ({
      status: session.status,
      user: session.user,
      configError: firebaseConfigError,
      signIn,
      signOut,
      signInWithEmail,
      signUpWithEmail,
      resetPassword,
    }),
    [session.status, session.user, signIn, signOut, signInWithEmail, signUpWithEmail, resetPassword],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
