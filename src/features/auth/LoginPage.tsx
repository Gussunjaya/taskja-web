import { LogIn } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Brand } from '@/shared/layout/Brand'
import { useNow } from '@/shared/hooks/use-now'
import { formatWitaLongDate, formatWitaTime, getWitaGreeting } from '@/shared/lib/wita-date'
import { Button } from '@/shared/ui/button'

export function LoginPage() {
  const navigate = useNavigate()
  const now = useNow(30_000)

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
              onClick={() => navigate('/', { replace: true })}
            >
              <LogIn aria-hidden="true" className="size-4" />
              Masuk dengan Google
            </Button>

            <p className="mt-3 max-w-sm text-[0.75rem] leading-relaxed text-muted-foreground">
              Autentikasi Google aktif pada tahap Firebase. Untuk sekarang tombol ini membuka
              pratinjau workspace dengan tema yang sama.
            </p>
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
