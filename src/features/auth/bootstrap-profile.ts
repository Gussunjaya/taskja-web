import { doc, getDoc, setDoc, type Firestore } from 'firebase/firestore'
import { profileSchema } from '@/shared/repositories/profile-schema'
import type { AuthUser } from './auth-context'

/**
 * First sign-in creates the profile row. Every later sign-in is a no-op, so a
 * name the owner edited in Taskja is never overwritten by the Google account.
 */
export async function bootstrapProfile(db: Firestore, user: AuthUser): Promise<void> {
  const email = user.email
  if (!email) throw new Error('Akun Google ini tidak memberikan alamat email.')

  const ref = doc(db, 'users', user.uid)
  const snapshot = await getDoc(ref)
  if (snapshot.exists()) return

  const stamp = new Date().toISOString()
  const profile = profileSchema.parse({
    displayName: user.displayName?.trim() || email.split('@')[0],
    email,
    photoURL: user.photoURL,
    theme: 'system',
    timezone: 'Asia/Makassar',
    createdAt: stamp,
    updatedAt: stamp,
  })

  await setDoc(ref, profile)
}