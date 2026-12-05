import { ArrowRight, CalendarDays, Check, Clock, Flame, Repeat } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { buildHabitLogIndex, isMilestoneStreak } from '@/features/habits/habits-selectors'
import { HABIT_COLOR_TOKENS, HABIT_ICON_COMPONENTS } from '@/features/habits/habit-appearance'
import { RollingCounter } from '@/features/habits/RollingCounter'
import { StreakBurst } from '@/features/habits/StreakBurst'
import { useHabitLogs, useHabits } from '@/features/habits/use-habits'
import type { Habit } from '@/features/habits/habit-schema'
import { describeTaskDue, isTaskOverdue } from '@/features/tasks/task-selectors'
import { TASK_PRIORITY_LABEL } from '@/features/tasks/task-priority'
import { UrgentTaskReminderModal } from '@/features/tasks/UrgentTaskReminderModal'
import { useTasks } from '@/features/tasks/use-tasks'
import type { Task } from '@/features/tasks/task-schema'
import { useNow } from '@/shared/hooks/use-now'
import { cn } from '@/shared/lib/utils'
import {
  formatWitaLongDate,
  getWitaDateKey,
  getWitaGreeting,
  getWitaNowParts,
} from '@/shared/lib/wita-date'
import { fadeUp, springSnappy, springSoft, staggerChildren } from '@/shared/motion/presets'
import { useToast } from '@/shared/store/use-toast-store'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { EmptyState } from '@/shared/ui/empty-state'
import { PageHeader } from '@/shared/ui/page-header'
import {
  selectHabitStrip,
  selectPriorityFocus,
  selectStreakHighlight,
  selectTaskProgress,
} from './overview-selectors'

const PRIORITY_BADGE = {
  low: 'neutral',
  medium: 'primary',
  high: 'warning',
} as const

const PRIORITY_DOT = {
  low: 'bg-muted-foreground/50',
  medium: 'bg-primary',
  high: 'bg-warning',
} as const

const METER_FILL = {
  primary: 'bg-primary',
  success: 'bg-success',
  neutral: 'bg-muted-foreground/50',
} as const

function clampPercent(value: number): number {
  if (Number.isNaN(value)) return 0
  return Math.max(0, Math.min(100, value))
}

type Meter = {
  label: string
  value: string
  percent: number
  tone: keyof typeof METER_FILL
}

function ProgressMeters({ meters }: { meters: readonly Meter[] }) {
  const reduceMotion = useReducedMotion()

  return (
    <dl className="mt-5 space-y-4">
      {meters.map((meter) => (
        <div key={meter.label}>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-[0.75rem] font-medium text-muted-foreground">{meter.label}</dt>
            <dd className="tabular text-[0.8125rem] font-semibold text-foreground">{meter.value}</dd>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
            <motion.div
              initial={false}
              animate={{ width: `${clampPercent(meter.percent)}%` }}
              transition={reduceMotion ? { duration: 0 } : springSoft}
              className={cn('h-full rounded-full', METER_FILL[meter.tone])}
            />
          </div>
        </div>
      ))}
    </dl>
  )
}

function FocusRow({ task, todayKey }: { task: Task; todayKey: string }) {
  const overdue = isTaskOverdue(task, todayKey)
  const dueLabel = describeTaskDue(task, todayKey)

  return (
    <li className="flex items-start gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-card-soft">
      <span
        aria-hidden="true"
        className={cn('mt-1.5 size-2 shrink-0 rounded-full', PRIORITY_DOT[task.priority])}
      />
      <div className="min-w-0 flex-1">
        <p className="text-[0.875rem] font-medium leading-snug text-foreground">{task.title}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <Badge variant={PRIORITY_BADGE[task.priority]}>{TASK_PRIORITY_LABEL[task.priority]}</Badge>
          {dueLabel ? (
            <span
              className={cn(
                'tabular inline-flex items-center gap-1 text-[0.6875rem] font-medium text-muted-foreground',
                overdue && 'font-semibold text-destructive',
              )}
            >
              <CalendarDays aria-hidden="true" className="size-3" />
              {dueLabel}
            </span>
          ) : null}
        </div>
      </div>
    </li>
  )
}

type OverviewHabitRowProps = {
  habit: Habit
  doneToday: boolean
  burstToken?: number
  burstMilestone?: boolean
  onToggle: (habit: Habit) => void
}

/** Compact one-tap check-in for the Overview strip — same write as the Habits page. */
function OverviewHabitRow({
  habit,
  doneToday,
  burstToken,
  burstMilestone,
  onToggle,
}: OverviewHabitRowProps) {
  const reduceMotion = useReducedMotion()
  const tokens = HABIT_COLOR_TOKENS[habit.color]
  const Icon = HABIT_ICON_COMPONENTS[habit.icon]

  return (
    <motion.li
      layout
      transition={springSoft}
      className="flex items-center gap-3 rounded-2xl border border-border bg-card-soft px-3 py-2.5"
    >
      <span
        aria-hidden="true"
        className={cn('grid size-9 shrink-0 place-items-center rounded-xl', tokens.soft, tokens.text)}
      >
        <Icon className="size-4" strokeWidth={1.9} />
      </span>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[0.8125rem] font-semibold text-foreground">{habit.name}</p>
        <span className={cn('mt-0.5 inline-flex items-center gap-1 text-[0.6875rem] font-medium', tokens.text)}>
          <Flame aria-hidden="true" className="size-3" />
          <RollingCounter value={habit.currentStreak} label="hari beruntun" />
        </span>
      </div>

      <button
        type="button"
        role="checkbox"
        aria-checked={doneToday}
        aria-label={
          doneToday
            ? `Batalkan check-in "${habit.name}" hari ini`
            : `Check-in "${habit.name}" hari ini`
        }
        onClick={() => onToggle(habit)}
        className={cn(
          'grid size-11 shrink-0 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
          tokens.text,
        )}
      >
        <motion.span
          aria-hidden="true"
          initial={false}
          whileTap={reduceMotion ? undefined : { scale: 0.9 }}
          animate={{ scale: doneToday ? 1 : 0.94 }}
          transition={springSnappy}
          className={cn(
            'relative grid size-8 place-items-center rounded-full border transition-colors duration-200',
            doneToday ? 'border-transparent bg-current' : 'border-border-strong bg-card',
          )}
        >
          {doneToday ? (
            <Check className="size-4 text-card" strokeWidth={3} />
          ) : (
            <Icon className="size-4" strokeWidth={2} />
          )}
          {doneToday && burstToken ? (
            <StreakBurst
              key={burstToken}
              variant={burstMilestone ? 'milestone' : 'default'}
              className="absolute inset-0"
            />
          ) : null}
        </motion.span>
      </button>
    </motion.li>
  )
}

export function TodayOverviewPage() {
  const now = useNow(60_000)
  const todayKey = getWitaDateKey(now)
  const { tasks } = useTasks()
  const { habits, checkIn, undoCheckIn } = useHabits()
  const logs = useHabitLogs()
  const { notify } = useToast()
  const [bursts, setBursts] = useState<Record<string, { token: number; milestone: boolean }>>({})

  const index = useMemo(() => buildHabitLogIndex(logs), [logs])
  const progress = useMemo(() => selectTaskProgress(tasks, todayKey), [tasks, todayKey])
  const focus = useMemo(() => selectPriorityFocus(tasks, todayKey), [tasks, todayKey])
  const strip = useMemo(() => selectHabitStrip(habits, index, todayKey), [habits, index, todayKey])
  const streak = useMemo(() => selectStreakHighlight(habits), [habits])

  const habitsDone = strip.filter((item) => item.doneToday).length
  const { hour, minute } = getWitaNowParts(now)
  const dayPercent = Math.round(((hour * 60 + minute) / 1440) * 100)

  const taskPercent = progress.total === 0 ? 0 : (progress.done / progress.total) * 100
  const habitPercent = strip.length === 0 ? 0 : (habitsDone / strip.length) * 100

  const handleHabitToggle = (habit: Habit): void => {
    if (index.get(habit.id)?.has(todayKey)) {
      void undoCheckIn(habit.id, todayKey).catch(() => {
        notify({
          title: 'Gagal membatalkan check-in',
          description: 'Perubahan dibatalkan dan daftar kembali seperti semula. Coba lagi.',
          tone: 'danger',
        })
      })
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
      .catch(() => {
        notify({
          title: 'Gagal menyimpan check-in',
          description: 'Perubahan dibatalkan dan daftar kembali seperti semula. Coba lagi.',
          tone: 'danger',
        })
      })
  }

  const meters: Meter[] = [
    {
      label: 'Task',
      value: `${progress.done}/${progress.total}`,
      percent: taskPercent,
      tone: 'primary',
    },
    {
      label: 'Habit',
      value: `${habitsDone}/${strip.length}`,
      percent: habitPercent,
      tone: 'success',
    },
    { label: 'Hari berjalan', value: `${dayPercent}%`, percent: dayPercent, tone: 'neutral' },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title={getWitaGreeting(now)}
        description="Ini ringkasan harimu. Task, habit, dan streak dihitung pada zona waktu WITA."
        meta={formatWitaLongDate(now)}
      />

      <motion.div
        variants={staggerChildren}
        initial="hidden"
        animate="visible"
        className="grid gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-12"
      >
        <motion.section
          variants={fadeUp}
          aria-labelledby="overview-progress-heading"
          className="bento md:col-span-1 lg:col-span-4 bento-hover"
          whileHover="hover"
          whileTap="tap"
        >
          <h2 id="overview-progress-heading" className="font-display text-[0.9375rem] font-semibold">
            Hari ini
          </h2>
          <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted-foreground">
            Seberapa jauh harimu berjalan, dari task sampai habit.
          </p>
          <ProgressMeters meters={meters} />
        </motion.section>

        <motion.section
          variants={fadeUp}
          aria-labelledby="overview-focus-heading"
          className="bento md:col-span-1 lg:col-span-8 bento-hover"
          whileHover="hover"
          whileTap="tap"
        >
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            <div className="min-w-0">
              <h2
                id="overview-focus-heading"
                className="font-display text-[0.9375rem] font-semibold"
              >
                Fokus prioritas
              </h2>
              <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted-foreground">
                Maksimal tiga task paling mendesak: yang terlambat lebih dulu, lalu prioritas
                tinggi, lalu yang bertenggat hari ini.
              </p>
            </div>
            <Button asChild variant="ghost" size="sm" className="shrink-0">
              <Link to="/tasks">
                Semua task
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </Button>
          </div>

          <div className="mt-4 border-t border-border pt-3">
            {focus.length > 0 ? (
              <ul className="-mx-2">
                {focus.map((task) => (
                  <FocusRow key={task.id} task={task} todayKey={todayKey} />
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={Flame}
                title="Belum ada yang mendesak"
                description="Begitu ada task terlambat, berprioritas tinggi, atau bertenggat hari ini, ringkasannya muncul di sini."
                action={
                  <Button asChild variant="outline" size="sm">
                    <Link to="/tasks">Buka daftar task</Link>
                  </Button>
                }
                className="py-8"
              />
            )}
          </div>
        </motion.section>

        <motion.section
          variants={fadeUp}
          aria-labelledby="overview-habit-heading"
          className="bento md:col-span-1 lg:col-span-8 bento-hover"
          whileHover="hover"
          whileTap="tap"
        >
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            <div className="min-w-0">
              <h2
                id="overview-habit-heading"
                className="font-display text-[0.9375rem] font-semibold"
              >
                Habit hari ini
              </h2>
              <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted-foreground">
                Satu check-in per hari, dicatat pada tanggal WITA. Ketuk untuk menandai.
              </p>
            </div>
            {strip.length > 0 ? (
              <span className="tabular shrink-0 rounded-full border border-border px-2.5 py-1 text-[0.6875rem] font-semibold text-muted-foreground">
                {habitsDone}/{strip.length} hari ini
              </span>
            ) : null}
          </div>

          <div className="mt-4 border-t border-border pt-3">
            {strip.length > 0 ? (
              <ul className="grid gap-2 sm:grid-cols-2">
                {strip.map((item) => (
                  <OverviewHabitRow
                    key={item.habit.id}
                    habit={item.habit}
                    doneToday={item.doneToday}
                    burstToken={bursts[item.habit.id]?.token}
                    burstMilestone={bursts[item.habit.id]?.milestone}
                    onToggle={handleHabitToggle}
                  />
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={Repeat}
                title="Belum ada habit"
                description="Habit yang kamu tambahkan akan muncul di sini, siap dicentang satu ketukan."
                action={
                  <Button asChild variant="outline" size="sm">
                    <Link to="/habits">Tambah habit</Link>
                  </Button>
                }
                className="py-8"
              />
            )}
          </div>
        </motion.section>

        <motion.section
          variants={fadeUp}
          aria-labelledby="overview-streak-heading"
          className="bento flex flex-col md:col-span-1 lg:col-span-4 bento-hover"
          whileHover="hover"
          whileTap="tap"
        >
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
            <p className="font-display text-4xl font-semibold leading-none">
              <RollingCounter value={streak.current} label="hari beruntun" />
            </p>
            <p className="mt-2 text-[0.75rem] font-medium text-muted-foreground">hari beruntun</p>
            <p className="mt-3 border-t border-border pt-3 text-[0.6875rem] text-muted-foreground">
              Terpanjang <span className="tabular font-semibold text-foreground">{streak.longest}</span>
            </p>
            {strip.length === 0 ? (
              <Button asChild variant="ghost" size="sm" className="mt-2 -ml-2">
                <Link to="/habits">
                  Mulai habit
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </Button>
            ) : null}
          </div>
        </motion.section>

        <motion.aside
          variants={fadeUp}
          className="rounded-3xl bg-primary-soft/60 p-5 sm:p-6 md:col-span-2 lg:col-span-12 bento-hover"
          whileHover="hover"
          whileTap="tap"
        >
          <div className="flex items-center gap-2 text-primary">
            <Clock aria-hidden="true" className="size-4" />
            <p className="font-display text-[0.8125rem] font-semibold">Hari dimulai 00.00 WITA</p>
          </div>
          <p className="mt-2 text-[0.8125rem] leading-relaxed text-muted-foreground">
            Tanggal dan streak memakai batas hari yang sama, 00.00 WITA, supaya check-in lewat
            tengah malam tetap masuk ke hari yang benar.
          </p>
        </motion.aside>
      </motion.div>

      <UrgentTaskReminderModal tasks={tasks} onDismiss={() => {}} />
    </div>
  )
}
