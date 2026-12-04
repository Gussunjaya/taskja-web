import { Repeat, TrendingUp } from 'lucide-react'
import { EmptyState } from '@/shared/ui/empty-state'
import { PageHeader } from '@/shared/ui/page-header'

export function HabitsPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Habits"
        description="Kebiasaan harian dengan streak yang dihitung per hari WITA."
        meta="0 habit"
      />

      <section aria-label="Daftar habit" className="bento">
        <EmptyState
          icon={Repeat}
          title="Belum ada habit"
          description="Habit yang kamu tambahkan akan tampil sebagai kartu, dengan streak dan riwayat tujuh hari terakhir."
          className="py-16"
        />
      </section>

      <section className="flex gap-3 rounded-2xl border border-border bg-card-soft px-4 py-3.5">
        <span
          aria-hidden="true"
          className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-success-soft text-success"
        >
          <TrendingUp className="size-4" />
        </span>
        <p className="text-[0.8125rem] leading-relaxed text-muted-foreground">
          <span className="font-semibold text-foreground">Cara streak dihitung.</span> Satu
          check-in per tanggal WITA. Hari beruntun bertambah bila kemarin juga tercatat, dan
          kembali ke satu setelah ada hari yang terlewat.
        </p>
      </section>
    </div>
  )
}
