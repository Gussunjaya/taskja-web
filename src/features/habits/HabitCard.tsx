import { motion, useReducedMotion } from 'framer-motion'
import { Archive, ArchiveRestore, Check, Flame, Pencil, TriangleAlert } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { springSnappy, springSoft } from '@/shared/motion/presets'
import { Button } from '@/shared/ui/button'
import { DiscordSyncBadge } from '@/shared/ui/discord-sync-badge'
import { formatWitaDate } from '@/shared/lib/wita-date'
import { HABIT_COLOR_TOKENS, HABIT_ICON_COMPONENTS } from './habit-appearance'
import { isStreakAtRisk } from './streak-engine'
import { RollingCounter } from './RollingCounter'
import { StreakBurst } from './StreakBurst'
import type { HabitDay } from './habits-selectors'
import type { Habit } from './habit-schema'

type HabitCardProps = {
  habit: Habit
  todayKey: string
  week: readonly HabitDay[]
  doneToday: boolean
  /** Bumped by the page after a successful check-in to replay the burst. */
  burstToken?: number
  /** Milestone check-in — the burst runs the richer variant. */
  burstMilestone?: boolean
  onToggle: (habit: Habit) => void
  onEdit: (habit: Habit) => void
  onToggleArchive: (habit: Habit) => void
}

export function HabitCard({
  habit,
  todayKey,
  week,
  doneToday,
  burstToken,
  burstMilestone,
  onToggle,
  onEdit,
  onToggleArchive,
}: HabitCardProps) {
  const reduceMotion = useReducedMotion()
  const tokens = HABIT_COLOR_TOKENS[habit.color]
  const Icon = HABIT_ICON_COMPONENTS[habit.icon]
  const atRisk = isStreakAtRisk(habit, todayKey)

  return (
    <motion.li
      layout
      transition={springSoft}
      className={cn(
        'group/card flex flex-col gap-3 rounded-2xl border border-border bg-card-soft p-4',
        habit.archived && 'border-dashed',
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn('grid size-10 shrink-0 place-items-center rounded-2xl', tokens.soft, tokens.text)}
        >
          <Icon aria-hidden="true" className="size-[18px]" strokeWidth={1.9} />
        </span>

        <div className="min-w-0 flex-1">
          <p className={cn('truncate text-sm font-semibold', habit.archived ? 'text-muted-foreground' : 'text-foreground')}>
            {habit.name}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.6875rem] font-medium text-muted-foreground">
            <span className={cn('inline-flex items-center gap-1', tokens.text)}>
              <Flame aria-hidden="true" className="size-3.5" />
              <RollingCounter value={habit.currentStreak} label="hari beruntun" />
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular">Rekor {habit.longestStreak}</span>
            {atRisk ? (
              <span className="inline-flex items-center gap-1 font-semibold text-warning">
                <TriangleAlert aria-hidden="true" className="size-3.5" />
                Hampir putus
              </span>
            ) : null}
            <DiscordSyncBadge origin={habit.origin} updatedAt={habit.updatedAt} />
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {habit.archived ? (
            <span className="grid size-11 place-items-center rounded-full text-muted-foreground">
              <Archive aria-hidden="true" className="size-4" />
            </span>
          ) : (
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
                  'relative grid size-9 place-items-center rounded-full border transition-colors duration-200',
                  doneToday
                    ? 'border-transparent bg-current'
                    : 'border-border-strong bg-card group-hover/card:border-current',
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
          )}

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Ubah "${habit.name}"`}
            onClick={() => onEdit(habit)}
          >
            <Pencil aria-hidden="true" className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={habit.archived ? `Pulihkan "${habit.name}"` : `Arsipkan "${habit.name}"`}
            onClick={() => onToggleArchive(habit)}
          >
            {habit.archived ? (
              <ArchiveRestore aria-hidden="true" className="size-4" />
            ) : (
              <Archive aria-hidden="true" className="size-4" />
            )}
          </Button>
        </div>
      </div>

      <ol aria-label={`Tujuh hari terakhir: ${habit.name}`} className="flex items-center gap-1">
        {week.map((day) => (
          <li
            key={day.dateKey}
            className={cn(
              'h-1.5 flex-1 rounded-full transition-colors',
              day.done ? cn(tokens.text, 'bg-current') : 'bg-muted',
            )}
          >
            <span className="sr-only">
              {formatWitaDate(day.dateKey, todayKey)}: {day.done ? 'tercatat' : 'belum tercatat'}
            </span>
          </li>
        ))}
      </ol>
    </motion.li>
  )
}
