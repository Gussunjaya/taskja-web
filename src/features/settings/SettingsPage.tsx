import { User } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useNow } from '@/shared/hooks/use-now'
import { formatWitaLongDate } from '@/shared/lib/wita-date'
import { Button } from '@/shared/ui/button'
import { PageHeader } from '@/shared/ui/page-header'
import { ThemeSelector } from './ThemeSelector'

export function SettingsPage() {
  const now = useNow(60_000)

  return (
    <div className="space-y-5">
      <PageHeader
        title="Pengaturan"
        description="Tema, profil, dan zona waktu yang dipakai Taskja untuk menghitung hari."
      />

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-12">
        <section aria-labelledby="settings-profile" className="bento lg:col-span-5">
          <h2 id="settings-profile" className="font-display text-[0.9375rem] font-semibold">
            Profil
          </h2>

          <div className="mt-4 flex items-center gap-3">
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

          <p className="mt-4 text-[0.8125rem] leading-relaxed text-muted-foreground">
            Masuk dengan Google menghubungkan task dan habit ke akunmu. Pilihan tema tetap
            tersimpan di perangkat ini.
          </p>

          <Button asChild variant="outline" size="sm" className="mt-4">
            <Link to="/login">Buka halaman masuk</Link>
          </Button>
        </section>

        <section aria-labelledby="settings-appearance" className="bento lg:col-span-7">
          <h2 id="settings-appearance" className="font-display text-[0.9375rem] font-semibold">
            Tampilan
          </h2>
          <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted-foreground">
            Perubahan tema berlaku langsung dan tersimpan saat halaman dimuat ulang.
          </p>
          <ThemeSelector />
        </section>

        <section aria-labelledby="settings-timezone" className="bento lg:col-span-12">
          <h2 id="settings-timezone" className="font-display text-[0.9375rem] font-semibold">
            Zona waktu
          </h2>
          <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted-foreground">
            Semua tanggal, tenggat, dan streak memakai satu batas hari: tengah malam WITA.
          </p>

          <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="min-w-0 border-t border-border pt-2.5">
              <dt className="text-[0.75rem] text-muted-foreground">Zona waktu</dt>
              <dd className="mt-0.5 truncate text-sm font-medium">Asia/Makassar</dd>
            </div>
            <div className="min-w-0 border-t border-border pt-2.5">
              <dt className="text-[0.75rem] text-muted-foreground">Offset</dt>
              <dd className="tabular mt-0.5 text-sm font-medium">UTC+8</dd>
            </div>
            <div className="min-w-0 border-t border-border pt-2.5">
              <dt className="text-[0.75rem] text-muted-foreground">Hari berganti</dt>
              <dd className="tabular mt-0.5 text-sm font-medium">00.00 WITA</dd>
            </div>
            <div className="min-w-0 border-t border-border pt-2.5">
              <dt className="text-[0.75rem] text-muted-foreground">Hari ini</dt>
              <dd className="tabular mt-0.5 text-sm font-medium">{formatWitaLongDate(now)}</dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  )
}
