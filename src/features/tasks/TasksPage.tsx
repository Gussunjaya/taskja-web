import { ListChecks } from 'lucide-react'
import { EmptyState } from '@/shared/ui/empty-state'
import { PageHeader } from '@/shared/ui/page-header'

export function TasksPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Tasks"
        description="Semua task dalam satu daftar, terurut dari yang paling mendesak."
        meta="0 task"
      />

      <section aria-label="Daftar task" className="bento">
        <EmptyState
          icon={ListChecks}
          title="Belum ada task"
          description="Task yang kamu tambahkan akan muncul di sini, lengkap dengan prioritas dan tenggatnya."
          className="py-16"
        />
      </section>

      <section className="rounded-2xl border border-border bg-card-soft px-4 py-3.5 text-[0.8125rem] leading-relaxed text-muted-foreground">
        <span className="font-semibold text-foreground">Urutan tampilan.</span> Task terlambat
        lebih dulu, lalu yang bertenggat hari ini, lalu sisanya menurut prioritas. Tanggal
        mengikuti zona waktu WITA.
      </section>
    </div>
  )
}
