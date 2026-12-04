import { Bot } from 'lucide-react'
import { useAuth } from '@/features/auth/use-auth'
import { useNow } from '@/shared/hooks/use-now'
import { isOwner } from '@/shared/lib/owner'
import { formatWitaLongDate } from '@/shared/lib/wita-date'
import { useRepositoryBundle } from '@/shared/repositories/use-repositories'
import { PageHeader } from '@/shared/ui/page-header'
import { OwnerDiscordSyncCard } from './OwnerDiscordSyncCard'
import { ProfileCard } from './ProfileCard'
import { ThemeSelector } from './ThemeSelector'

export function SettingsPage() {
  const now = useNow(60_000)
  const { user } = useAuth()
  const bundle = useRepositoryBundle()

  // The Discord card is gated on the real owner UID *and* a live Firestore
  // bundle; without either, there is nothing real to show.
  const showDiscordCard = isOwner(user?.uid) && bundle !== null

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
          <ProfileCard />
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

        {showDiscordCard ? (
          <section aria-labelledby="settings-discord" className="bento lg:col-span-12">
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="grid size-8 place-items-center rounded-xl bg-primary-soft text-primary"
              >
                <Bot className="size-4" />
              </span>
              <h2 id="settings-discord" className="font-display text-[0.9375rem] font-semibold">
                Bot Discord
              </h2>
            </div>
            <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted-foreground">
              Status taskja-bot untuk akun pemilik. Hanya bisa dibaca — datanya ditulis oleh bot.
            </p>
            <OwnerDiscordSyncCard />
          </section>
        ) : null}
      </div>
    </div>
  )
}