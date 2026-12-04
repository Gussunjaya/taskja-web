import { Plus, Repeat, TrendingUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { useNow } from '@/shared/hooks/use-now'
import { getWitaDateKey } from '@/shared/lib/wita-date'
import { useToast } from '@/shared/store/use-toast-store'
import { Button } from '@/shared/ui/button'
import { EmptyState } from '@/shared/ui/empty-state'
import { PageHeader } from '@/shared/ui/page-header'
import { HabitCard } from './HabitCard'
import { HabitDialog } from './HabitDialog'
import type { HabitDialogValues } from './HabitDialog'
import {
  buildHabitLogIndex,
  isHabitCheckedOn,
  isMilestoneStreak,
  partitionHabits,
  selectHabitSummary,
  selectHabitWeek,
} from './habits-selectors'
import { useHabitLogs, useHabits } from './use-habits'
import type { Habit } from './habit-schema'

export function HabitsPage() {
  const now = useNow(60_000)
  const todayKey = getWitaDateKey(now)
  const { habits, createHabit, updateHabit, checkIn, undoCheckIn } = useHabits()
  const logs = useHabitLogs()
  const { notify } = useToast()

  const index = useMemo(() => buildHabitLogIndex(logs), [logs])
  const { active, archived } = useMemo(() => partitionHabits(habits), [habits])
  const summary = useMemo(() => selectHabitSummary(habits, index, todayKey), [habits, index, todayKey])

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Habit | null>(null)
  const [bursts, setBursts] = useState<Record<string, { token: number; milestone: boolean }>>({})

  const reportFailure = (title: string): void => {
    notify({
      title,
      description: 'Perubahan dibatalkan dan daftar kembali seperti semula. Coba lagi.',
      tone: 'danger',
    })
  }

  const openCreate = (): void => {
    setEditing(null)
    setDialogOpen(true)
  }

  const openEdit = (habit: Habit): void => {
    setEditing(habit)
    setDialogOpen(true)
  }

  const handleToggle = (habit: Habit): void => {
    if (isHabitCheckedOn(habit.id, todayKey, index)) {
      void undoCheckIn(habit.id, todayKey).catch(() => reportFailure('Gagal membatalkan check-in'))
      return
    }

    void checkIn(habit.id, todayKey)
      .then((result) => {
        const milestone = isMilestoneStreak(result.habit.currentStreak)
        setBursts((prev) => ({
          ...prev,
          [habit.id]: { token: (prev[habit.id]?.token ?? 0) + 1, milestone },
        }))
        if (milestone) {
          notify({
            title: `Streak ${result.habit.currentStreak} hari!`,
            description: habit.name,
            tone: 'success',
          })
        }
      })
      .catch(() => reportFailure('Gagal menyimpan check-in'))
  }

  const handleToggleArchive = (habit: Habit): void => {
    const nextArchived = !habit.archived

    void updateHabit(habit.id, { archived: nextArchived })
      .then(() => {
        notify({
          title: nextArchived ? 'Habit diarsipkan' : 'Habit dipulihkan',
          description: habit.name,
          action: {
            label: 'Urungkan',
            onSelect: () => {
              void updateHabit(habit.id, { archived: habit.archived }).catch(() =>
                reportFailure('Gagal mengembalikan arsip habit'),
              )
            },
          },
        })
      })
      .catch(() => reportFailure('Gagal mengubah arsip habit'))
  }

  const handleSubmit = async (values: HabitDialogValues): Promise<void> => {
    if (editing) await updateHabit(editing.id, values)
    else await createHabit({ ...values, archived: false })
  }

  const renderList = (list: readonly Habit[]): ReactNode => (
    <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      {list.map((habit) => (
        <HabitCard
          key={habit.id}
          habit={habit}
          todayKey={todayKey}
          week={selectHabitWeek(habit.id, index, todayKey)}
          doneToday={isHabitCheckedOn(habit.id, todayKey, index)}
          burstToken={bursts[habit.id]?.token}
          burstMilestone={bursts[habit.id]?.milestone}
          onToggle={handleToggle}
          onEdit={openEdit}
          onToggleArchive={handleToggleArchive}
        />
      ))}
    </ul>
  )

  const meta =
    habits.length === 0
      ? 'Belum ada habit'
      : `${summary.active} aktif · ${summary.checkedToday} tercatat hari ini`

  return (
    <div className="space-y-5">
      <PageHeader
        title="Habits"
        description="Kebiasaan harian dengan streak yang dihitung per hari WITA. Satu check-in untuk setiap tanggal."
        meta={meta}
        actions={
          <Button type="button" onClick={openCreate}>
            <Plus aria-hidden="true" className="size-4" />
            Habit baru
          </Button>
        }
      />

      {habits.length === 0 ? (
        <section aria-label="Daftar habit" className="bento">
          <EmptyState
            icon={Repeat}
            title="Belum ada habit"
            description="Tambahkan habit pertamamu. Setiap kartu menampilkan streak dan riwayat tujuh hari terakhir."
            action={
              <Button type="button" variant="outline" size="sm" onClick={openCreate}>
                Habit baru
              </Button>
            }
            className="py-16"
          />
        </section>
      ) : (
        <div className="space-y-6">
          <section aria-label="Habit aktif" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
              <h2 className="font-display text-sm font-semibold text-foreground">Habit aktif</h2>
              {active.length > 0 ? (
                <p className="tabular text-[0.75rem] font-medium text-muted-foreground">
                  {summary.checkedToday}/{summary.active} tercatat hari ini
                </p>
              ) : null}
            </div>

            {active.length > 0 ? (
              renderList(active)
            ) : (
              <p className="rounded-2xl border border-dashed border-border bg-card-soft px-4 py-3 text-[0.8125rem] text-muted-foreground">
                Semua habit sedang diarsipkan. Pulihkan salah satu untuk melanjutkan check-in.
              </p>
            )}
          </section>

          {archived.length > 0 ? (
            <section aria-label="Habit diarsipkan" className="space-y-3">
              <h2 className="font-display text-sm font-semibold text-foreground">Arsip · {archived.length}</h2>
              {renderList(archived)}
            </section>
          ) : null}
        </div>
      )}

      <section className="flex gap-3 rounded-2xl border border-border bg-card-soft px-4 py-3.5">
        <span
          aria-hidden="true"
          className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-success-soft text-success"
        >
          <TrendingUp className="size-4" />
        </span>
        <p className="text-[0.8125rem] leading-relaxed text-muted-foreground">
          <span className="font-semibold text-foreground">Cara streak dihitung.</span> Satu check-in
          per tanggal WITA. Hari beruntun bertambah bila kemarin juga tercatat, dan kembali ke satu
          setelah ada hari yang terlewat.
        </p>
      </section>

      <HabitDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        habit={editing}
        onSubmit={handleSubmit}
      />
    </div>
  )
}
