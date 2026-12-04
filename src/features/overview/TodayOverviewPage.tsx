import { Clock, Flame, ListChecks, Target } from 'lucide-react'
import { useNow } from '@/shared/hooks/use-now'
import {
  formatWitaLongDate,
  getWitaGreeting,
} from '@/shared/lib/wita-date'
import { EmptyState } from '@/shared/ui/empty-state'
import { PageHeader } from '@/shared/ui/page-header'

const WEEK_RAIL = ['satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh'] as const

export function TodayOverviewPage() {
  const now = useNow(60_000)

  return (
    <div className="space-y-6">
      <PageHeader
        title={getWitaGreeting(now)}
        description="Ini ringkasan harimu. Task, habit, dan streak dihitung pada zona waktu WITA."
        meta={formatWitaLongDate(now)}
      />

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-12">
        <section aria-labelledby="overview-task-heading" className="bento lg:col-span-7">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2
                id="overview-task-heading"
                className="font-display text-[0.9375rem] font-semibold"
              >
                Task hari ini
              </h2>
              <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted-foreground">
                Yang perlu selesai hari ini, plus yang terlewat dari hari sebelumnya.
              </p>
            </div>
            <span className="tabular shrink-0 rounded-full border border-border px-2.5 py-1 text-[0.6875rem] font-semibold text-muted-foreground">
              0 selesai
            </span>
          </div>
          <div className="mt-4 border-t border-border">
            <EmptyState
              icon={ListChecks}
              title="Belum ada task hari ini"
              description="Task yang kamu tambahkan akan tampil di sini, terurut dari prioritas tertinggi."
              className="py-8"
            />
          </div>
        </section>

        <section aria-labelledby="overview-habit-heading" className="bento lg:col-span-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2
                id="overview-habit-heading"
                className="font-display text-[0.9375rem] font-semibold"
              >
                Habit
              </h2>
              <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted-foreground">
                Satu check-in per hari, dicatat pada tanggal WITA.
              </p>
            </div>
            <span className="tabular shrink-0 rounded-full border border-border px-2.5 py-1 text-[0.6875rem] font-semibold text-muted-foreground">
              0 hari ini
            </span>
          </div>

          <div className="mt-5" aria-hidden="true">
            <div className="flex items-center gap-1.5">
              {WEEK_RAIL.map((day) => (
                <span key={day} className="size-6 rounded-full border border-border bg-muted/40" />
              ))}
            </div>
            <p className="mt-2 text-[0.6875rem] font-medium text-muted-foreground">
              Tujuh hari terakhir
            </p>
          </div>

          <div className="mt-3 border-t border-border">
            <EmptyState
              icon={Target}
              title="Belum ada habit"
              description="Habit yang kamu tambahkan akan muncul sebagai kartu dengan streak dan riwayatnya."
              className="py-7"
            />
          </div>
        </section>

        <section aria-labelledby="overview-focus-heading" className="bento lg:col-span-5">
          <h2
            id="overview-focus-heading"
            className="font-display text-[0.9375rem] font-semibold"
          >
            Fokus prioritas
          </h2>
          <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted-foreground">
            Maksimal tiga task paling mendesak: yang terlambat lebih dulu, lalu yang bertenggat
            hari ini.
          </p>
          <div className="mt-4 border-t border-border">
            <EmptyState
              icon={Flame}
              title="Belum ada yang mendesak"
              description="Begitu ada task terlambat atau bertenggat hari ini, ringkasannya muncul di sini."
              className="py-7"
            />
          </div>
        </section>

        <section aria-labelledby="overview-streak-heading" className="bento flex flex-col lg:col-span-3">
          <div className="flex items-center justify-between gap-3">
            <h2
              id="overview-streak-heading"
              className="font-display text-[0.9375rem] font-semibold"
            >
              Streak
            </h2>
            <span
              aria-hidden="true"
              className="grid size-8 place-items-center rounded-xl bg-success-soft text-success"
            >
              <Flame className="size-4" />
            </span>
          </div>

          <div className="mt-auto pt-6">
            <p className="tabular font-display text-4xl font-semibold leading-none">0</p>
            <p className="mt-2 text-[0.75rem] font-medium text-muted-foreground">hari beruntun</p>
            <p className="mt-3 border-t border-border pt-3 text-[0.6875rem] text-muted-foreground">
              Terpanjang <span className="tabular font-semibold text-foreground">0</span>
            </p>
          </div>
        </section>

        <aside className="rounded-3xl bg-primary-soft/60 p-5 sm:p-6 lg:col-span-4">
          <div className="flex items-center gap-2 text-primary">
            <Clock aria-hidden="true" className="size-4" />
            <p className="font-display text-[0.8125rem] font-semibold">Hari dimulai 00.00 WITA</p>
          </div>
          <p className="mt-2 text-[0.8125rem] leading-relaxed text-muted-foreground">
            Tanggal dan streak memakai batas hari yang sama, 00.00 WITA, supaya check-in lewat
            tengah malam tetap masuk ke hari yang benar.
          </p>
        </aside>
      </div>
    </div>
  )
}
