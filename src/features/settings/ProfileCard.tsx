import { LogOut, User } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { profileSchema } from '@/shared/repositories/profile-schema'
import { useToast } from '@/shared/store/use-toast-store'
import { Button } from '@/shared/ui/button'
import { EmptyState } from '@/shared/ui/empty-state'
import { useProfile } from './use-profile'
import { useSessionStore } from './session-store'

const displayNameSchema = profileSchema.shape.displayName

/** Up to two letters so the fallback avatar reads at a glance. */
function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  const first = parts[0][0]
  const last = parts.length > 1 ? parts[parts.length - 1][0] : ''
  return `${first}${last}`.toUpperCase()
}

function Avatar({ name, photoURL }: { name: string; photoURL: string | null }) {
  if (photoURL) {
    return <img src={photoURL} alt="" className="size-11 shrink-0 rounded-2xl object-cover" />
  }

  return (
    <span
      aria-hidden="true"
      className="grid size-11 shrink-0 place-items-center rounded-2xl border border-border bg-primary-soft font-display text-sm font-semibold text-primary"
    >
      {initialsOf(name)}
    </span>
  )
}

/**
 * Profile section of Settings: display name (editable), Google email and the
 * locked WITA timezone (read-only), plus sign out.
 *
 * Email and timezone are echoed from the profile, never typed — the account owns
 * them. Sign out is a Phase 3 mock: it flips the session store and returns to
 * `/login`, since Firebase Auth arrives in Phase 4.
 */
export function ProfileCard() {
  const { profile, saveProfile } = useProfile()
  const { notify } = useToast()
  const navigate = useNavigate()
  const signedIn = useSessionStore((state) => state.signedIn)
  const signIn = useSessionStore((state) => state.signIn)
  const signOut = useSessionStore((state) => state.signOut)

  const [name, setName] = useState(profile?.displayName ?? '')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    if (!profile) return

    const parsed = displayNameSchema.safeParse(name)
    if (!parsed.success) {
      setError('Nama harus 1–80 karakter.')
      return
    }

    if (parsed.data === profile.displayName) {
      setName(parsed.data)
      setError(null)
      notify({ title: 'Tidak ada perubahan', description: 'Nama sudah sama.', tone: 'neutral' })
      return
    }

    setSaving(true)
    setError(null)

    try {
      await saveProfile({ displayName: parsed.data })
      setName(parsed.data)
      notify({ title: 'Nama disimpan', tone: 'success' })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Nama gagal disimpan. Coba lagi.')
      notify({ title: 'Gagal menyimpan', description: 'Perubahan nama dibatalkan.', tone: 'danger' })
    } finally {
      setSaving(false)
    }
  }

  const handleSignOut = (): void => {
    signOut()
    notify({
      title: 'Kamu keluar',
      description: 'Masuk lagi dengan Google untuk menyambungkan data.',
      tone: 'neutral',
    })
    navigate('/login')
  }

  const handleSignIn = (): void => {
    signIn()
    notify({ title: 'Masuk lagi', description: 'Pratinjau akun dipulihkan.', tone: 'success' })
  }

  if (!signedIn) {
    return (
      <div className="mt-4 space-y-4">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="grid size-11 shrink-0 place-items-center rounded-2xl border border-border bg-muted/50 text-muted-foreground"
          >
            <User className="size-5" strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-semibold">Belum masuk</p>
            <p className="truncate text-[0.75rem] text-muted-foreground">
              Tidak ada akun yang terhubung
            </p>
          </div>
        </div>

        <p className="text-[0.8125rem] leading-relaxed text-muted-foreground">
          Masuk dengan Google menghubungkan task dan habit ke akunmu. Pilihan tema tetap tersimpan
          di perangkat ini.
        </p>

        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm">
            <Link to="/login">Buka halaman masuk</Link>
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={handleSignIn}>
            Masuk lagi (pratinjau)
          </Button>
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <EmptyState
        icon={User}
        title="Profil belum tersedia"
        description="Baris profil belum ada di workspace ini. Muat ulang halaman untuk memuat ulang data."
      />
    )
  }

  return (
    <form
      onSubmit={(event) => {
        void handleSubmit(event)
      }}
      className="mt-4 space-y-4"
    >
      <div className="flex items-center gap-3">
        <Avatar name={profile.displayName} photoURL={profile.photoURL} />
        <div className="min-w-0">
          <p className="truncate font-display text-sm font-semibold">{profile.displayName}</p>
          <p className="truncate text-[0.75rem] text-muted-foreground">{profile.email}</p>
        </div>
      </div>

      <div>
        <label
          htmlFor="profile-display-name"
          className="mb-1.5 block text-[0.75rem] font-medium text-muted-foreground"
        >
          Nama tampilan
        </label>
        <input
          id="profile-display-name"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            if (error) setError(null)
          }}
          maxLength={80}
          autoComplete="name"
          aria-invalid={error !== null}
          aria-describedby={error ? 'profile-name-error' : undefined}
          className="h-11 w-full rounded-xl border border-border bg-card px-3 text-[0.875rem] text-foreground placeholder:text-muted-foreground/70 focus-visible:border-ring/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
        />
        {error ? (
          <p
            id="profile-name-error"
            role="alert"
            className="mt-1.5 text-[0.75rem] font-medium text-destructive"
          >
            {error}
          </p>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="profile-email"
            className="mb-1.5 block text-[0.75rem] font-medium text-muted-foreground"
          >
            Email
          </label>
          <input
            id="profile-email"
            value={profile.email}
            readOnly
            aria-readonly="true"
            className="h-11 w-full rounded-xl border border-border bg-muted/40 px-3 text-[0.875rem] text-muted-foreground focus-visible:outline-none"
          />
          <p className="mt-1.5 text-[0.6875rem] text-muted-foreground">
            Dari akun Google, tidak bisa diubah.
          </p>
        </div>

        <div>
          <label
            htmlFor="profile-timezone"
            className="mb-1.5 block text-[0.75rem] font-medium text-muted-foreground"
          >
            Zona waktu
          </label>
          <input
            id="profile-timezone"
            value={profile.timezone}
            readOnly
            aria-readonly="true"
            className="tabular h-11 w-full rounded-xl border border-border bg-muted/40 px-3 text-[0.875rem] text-muted-foreground focus-visible:outline-none"
          />
          <p className="mt-1.5 text-[0.6875rem] text-muted-foreground">
            Terkunci ke WITA, tidak bisa diubah.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        <Button type="submit" size="sm" disabled={saving}>
          {saving ? 'Menyimpan…' : 'Simpan nama'}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={handleSignOut}>
          <LogOut aria-hidden="true" className="size-4" />
          Keluar
        </Button>
      </div>
    </form>
  )
}
