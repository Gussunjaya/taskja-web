import { LogIn } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/features/auth/use-auth'
import { readReturnPath } from '@/features/auth/auth-navigation'
import { Brand } from '@/shared/layout/Brand'
import { useNow } from '@/shared/hooks/use-now'
import { formatWitaLongDate, formatWitaTime, getWitaGreeting } from '@/shared/lib/wita-date'
import { useToast } from '@/shared/store/use-toast-store'
import { Button } from '@/shared/ui/button'

export function LoginPage() {
  const { status, user, configError, signIn } = useAuth()
  const location = useLocation()
  const now = useNow(30_000)
  const { notify } = useToast()
  const [pending, setPending] = useState(false)

  // Already signed in (or returning from the Google redirect): go straight in.
  if (status === 'signed-in' && user !== null) {
    return <Navigate to={readReturnPath(location.state)} replace />
  }

  const handleSignIn = async (): Promise<void> => {
    setPending(true)
    try {
      await signIn()
    } catch (error) {
      notify({
        title: 'Masuk dengan Google gagal',
        description: error instanceof Error ? error.message : 'Coba lagi sebentar lagi.',
        tone: 'danger',
      })
    } finally {
      setPending(false)
    }
  }

  const blocked = configError !== null

  return (
    <main className="grid min-h-dvh grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)]">
      <section className="flex flex-col px-5 py-6 sm:px-10 sm:py-9">
        <Brand />

        <div className="flex flex-1 items-center py-14">
          <div className="w-full max-w-[26rem]">
            <h1 className="font-display text-[1.75rem] font-semibold leading-[1.15] tracking-tight text-balance sm:text-[2.125rem]">
              Satu ruang untuk task dan habit harianmu.
            </h1>
            <p className="mt-3 text-[0.875rem] leading-relaxed text-muted-foreground">
              Tenggat, prioritas, streak, dan riwayat check-in tersimpan di satu tempat — semuanya
              dihitung pada zona waktu WITA.
            </p>

            <Button
              type="button"
              size="lg"
              className="mt-7 w-full sm:w-auto"
              disabled={blocked || pending || status === 'loading'}
              onClick={() => {
                void handleSignIn()
              }}
            >
              <LogIn aria-hidden="true" className="size-4" />
              {pending ? 'Menghubungkan…' : 'Masuk dengan Google'}
            </Button>

            {configError ? (
              <p
                role="alert"
                className="mt-3 max-w-sm rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-[0.75rem] leading-relaxed text-destructive"
              >
                {configError}
              </p>
            ) : (
              <p className="mt-3 max-w-sm text-[0.75rem] leading-relaxed text-muted-foreground">
                Masuk dengan akun Google milikmu. Data task dan habit tersimpan di Firestore dan
                hanya bisa dibaca oleh akunmu.
              </p>
            )}
          </div>
        </div>

        <p className="text-[0.6875rem] text-muted-foreground">
          Taskja <span className="tabular">v0.1.0</span>
        </p>
      </section>

      <aside
        aria-hidden="true"
        className="relative hidden flex-col justify-between overflow-hidden border-l border-border bg-card-soft p-10 lg:flex"
      >
        <p className="text-[0.6875rem] font-semibold tracking-wide text-muted-foreground">
          Waktu Indonesia Tengah
        </p>

        <div>
          <p className="tabular font-display text-[5.5rem] font-semibold leading-none tracking-tighter">
            {formatWitaTime(now)}
          </p>
          <div className="mt-6 h-px w-full bg-border" />
          <p className="mt-4 max-w-[22rem] text-sm leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">{formatWitaLongDate(now)}.</span>{' '}
            {getWitaGreeting(now)} — hari baru dimulai pada 00.00 WITA.
          </p>
        </div>

        <p className="text-[0.6875rem] text-muted-foreground">Asia/Makassar, UTC+8</p>
      </aside>
    </main>
  )
}