import { Bot } from 'lucide-react'
import { useState } from 'react'
import { useNow } from '@/shared/hooks/use-now'
import { formatWitaLongDate } from '@/shared/lib/wita-date'
import { cn } from '@/shared/lib/utils'
import { PageHeader } from '@/shared/ui/page-header'
import { OwnerDiscordSyncCard } from './OwnerDiscordSyncCard'
import { ProfileCard } from './ProfileCard'
import { ThemeSelector } from './ThemeSelector'

const IS_DEV = import.meta.env.DEV
const HAS_OWNER_UID = Boolean(import.meta.env.VITE_OWNER_UID)

type DevPreviewSwitchProps = {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}

/** Dev-only control: hide the Discord card while `VITE_OWNER_UID` is unset. */
function DevPreviewSwitch({ checked, onCheckedChange }: DevPreviewSwitchProps) {
  return (
    <div className="mt-4 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-[0.8125rem] font-medium text-foreground">
          Pratinjau kartu Discord (dev)
        </p>
        <p className="mt-0.5 text-[0.75rem] leading-relaxed text-muted-foreground">
          Menampilkan kartu status bot dengan data contoh. Hilang sendiri saat VITE_OWNER_UID diisi.
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label="Pratinjau kartu Discord"
        onClick={() => onCheckedChange(!checked)}
        className={cn(
          'relative inline-flex h-11 w-14 shrink-0 items-center rounded-full border p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
          checked ? 'border-primary/40 bg-primary-soft' : 'border-border bg-muted',
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'size-7 rounded-full shadow-sm transition-transform duration-200',
            checked ? 'translate-x-5 bg-primary' : 'translate-x-0 bg-card',
          )}
        />
      </button>
    </div>
  )
}

export function SettingsPage() {
  const now = useNow(60_000)
  const [previewDiscord, setPreviewDiscord] = useState(true)

  // Owner gating: real owner (VITE_OWNER_UID set) always sees the card; in dev
  // the card is a toggleable preview so it can be reviewed before Phase 4.
  const showDiscordCard = HAS_OWNER_UID || (IS_DEV && previewDiscord)
  const showDevSwitch = IS_DEV && !HAS_OWNER_UID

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

        {showDevSwitch ? (
          <section aria-labelledby="settings-dev" className="bento-soft lg:col-span-12">
            <h2
              id="settings-dev"
              className="font-display text-[0.8125rem] font-semibold text-muted-foreground"
            >
              Alat pengembangan
            </h2>
            <DevPreviewSwitch checked={previewDiscord} onCheckedChange={setPreviewDiscord} />
          </section>
        ) : null}
      </div>
    </div>
  )
}
