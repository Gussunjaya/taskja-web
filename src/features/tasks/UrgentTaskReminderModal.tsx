import { AlertTriangle, Check, CalendarDays, ChevronDown, Clock } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import { cn } from '@/shared/lib/utils'
import { getWitaDateKey } from '@/shared/lib/wita-date'
import { describeTaskDue, isTaskOverdue } from './task-selectors'
import { TASK_PRIORITY_LABEL } from './task-priority'
import type { Task } from './task-schema'
import {
  easeOutSoft,
  fadeUp,
  listItem,
  springSnappy,
  springSoft,
  staggerChildren,
} from '@/shared/motion/presets'

const SESSION_DISMISSED_KEY = 'taskja-urgent-dismissed'

/**
 * Only auto-open when the app was loaded directly on the overview.
 * Navigating to the dashboard in-app must never blank it behind this modal —
 * the user pressed "Hari ini" to see the cards, not a blocking reminder.
 * The entry path is recorded in main.tsx at startup; reading
 * `location.pathname` here would be too late (this chunk loads on navigation).
 */
const ENTRY_PATH_KEY = 'taskja-entry-path'

export function UrgentTaskReminderModal({
  tasks,
  onDismiss,
}: {
  tasks: readonly Task[]
  onDismiss: () => void
}) {
  const reduceMotion = useReducedMotion()
  const [isOpen, setIsOpen] = useState(false)
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    overdue: true,
    highPriority: true,
    dueToday: true,
  })

  const todayKey = getWitaDateKey()

  const groups = useMemo(() => {
    const todayKey = getWitaDateKey()
    const overdue: Task[] = []
    const highPriority: Task[] = []
    const dueToday: Task[] = []

    for (const task of tasks) {
      if (task.completed) continue
      const bucket = task.dueDate
        ? task.dueDate < todayKey
          ? 'overdue'
          : task.dueDate === todayKey
          ? 'today'
          : 'upcoming'
        : 'none'

      if (bucket === 'overdue') overdue.push(task)
      else if (task.priority === 'high') highPriority.push(task)
      else if (bucket === 'today') dueToday.push(task)
    }

    return { overdue, highPriority, dueToday }
  }, [tasks])

  const totalUrgent = groups.overdue.length + groups.highPriority.length + groups.dueToday.length

  // Check if already dismissed this session
  useEffect(() => {
    if (sessionStorage.getItem(ENTRY_PATH_KEY) !== '/') return
    const dismissed = sessionStorage.getItem(SESSION_DISMISSED_KEY)
    if (!dismissed && totalUrgent > 0) {
      // Small delay to let the page settle
      const timer = setTimeout(() => setIsOpen(true), 800)
      return () => clearTimeout(timer)
    }
  }, [totalUrgent])

  const handleDismiss = () => {
    sessionStorage.setItem(SESSION_DISMISSED_KEY, '1')
    setIsOpen(false)
    onDismiss()
  }

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handleDismiss()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])

  const toggleGroup = (group: keyof typeof expandedGroups) => {
    setExpandedGroups((prev) => ({ ...prev, [group]: !prev[group] }))
  }

  if (!isOpen || totalUrgent === 0) return null

  const groupConfigs = [
    {
      key: 'overdue' as const,
      label: 'Terlambat',
      count: groups.overdue.length,
      icon: AlertTriangle,
      iconClass: 'text-destructive',
      badgeClass: 'bg-destructive/10 text-destructive border-destructive/20',
      tasks: groups.overdue,
    },
    {
      key: 'highPriority' as const,
      label: 'Prioritas Tinggi',
      count: groups.highPriority.length,
      icon: Clock,
      iconClass: 'text-warning',
      badgeClass: 'bg-warning/10 text-warning border-warning/20',
      tasks: groups.highPriority,
    },
    {
      key: 'dueToday' as const,
      label: 'Hari Ini',
      count: groups.dueToday.length,
      icon: CalendarDays,
      iconClass: 'text-primary',
      badgeClass: 'bg-primary/10 text-primary border-primary/20',
      tasks: groups.dueToday,
    },
  ] as const

  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={reduceMotion ? { duration: 0 } : easeOutSoft}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="urgent-modal-title"
    >
      <motion.div
        className="absolute inset-0 bg-black/30 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={reduceMotion ? { duration: 0 } : easeOutSoft}
        onClick={handleDismiss}
        aria-hidden="true"
      />

      <motion.div
        initial={reduceMotion ? {} : { opacity: 0, scale: 0.95, y: 20 }}
        animate={reduceMotion ? {} : { opacity: 1, scale: 1, y: 0 }}
        exit={reduceMotion ? {} : { opacity: 0, scale: 0.95, y: 20 }}
        transition={reduceMotion ? { duration: 0 } : springSoft}
        className="relative w-full max-w-lg rounded-3xl bg-card border border-border shadow-2xl overflow-hidden"
      >
        <div
          className="relative flex items-center gap-3 rounded-t-3xl border-b border-border bg-gradient-to-r from-warning/10 via-amber/10 to-primary/10 px-5 py-4"
        >
          <motion.span
            initial={false}
            animate={{ rotate: [0, -5, 5, 0] }}
            transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
            className="grid size-9 shrink-0 place-items-center rounded-xl bg-warning/20 text-warning"
          >
            <AlertTriangle className="size-5" strokeWidth={2} />
          </motion.span>
          <div>
            <h2 id="urgent-modal-title" className="font-display text-lg font-semibold text-foreground">
              Task mendesak menunggu
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {totalUrgent} task {totalUrgent === 1 ? 'butuh' : 'butuh'} perhatianmu hari ini
            </p>
          </div>
        </div>

        <motion.div
          variants={staggerChildren}
          initial="hidden"
          animate="visible"
          className="max-h-[60vh] overflow-y-auto p-5"
        >
          {groupConfigs.map((group) =>
            group.count > 0 ? (
              <motion.div key={group.key} variants={fadeUp}>
                <button
                  type="button"
                  onClick={() => toggleGroup(group.key)}
                  className="flex w-full items-center justify-between gap-3 px-2 py-2"
                  aria-expanded={expandedGroups[group.key]}
                >
                  <div className="flex items-center gap-2">
                    <motion.span
                      animate={{ rotate: expandedGroups[group.key] ? 180 : 0 }}
                      transition={springSnappy}
                      className="text-muted-foreground"
                    >
                      <ChevronDown className="size-4" />
                    </motion.span>
                    <group.icon
                      aria-hidden="true"
                      className={cn('size-4 shrink-0', group.iconClass)}
                    />
                    <span className="font-medium text-foreground">{group.label}</span>
                    <span
                      className={cn(
                        'tabular text-xs font-semibold rounded-full border px-2 py-0.5',
                        group.badgeClass,
                      )}
                    >
                      {group.count}
                    </span>
                  </div>
                </button>

                {expandedGroups[group.key] && (
                  <motion.ul
                    variants={staggerChildren}
                    initial="hidden"
                    animate="visible"
                    className="mt-2 space-y-2 pl-10 border-l border-border/50"
                  >
                    {group.tasks.map((task) => (
                      <motion.li key={task.id} variants={listItem}>
                        <div className="flex items-start gap-3 rounded-2xl px-3 py-2.5 hover:bg-card-soft transition-colors">
                          <span
                            aria-hidden="true"
                            className={cn(
                              'mt-1.5 size-2 shrink-0 rounded-full',
                              isTaskOverdue(task, todayKey)
                                ? 'bg-destructive'
                                : task.priority === 'high'
                                ? 'bg-warning'
                                : 'bg-primary',
                            )}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-[0.875rem] font-medium leading-snug text-foreground">
                              {task.title}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                              <span
                                className={cn(
                                  'tabular inline-flex items-center gap-1 text-[0.6875rem] font-medium',
                                  task.priority === 'high'
                                    ? 'text-warning'
                                    : isTaskOverdue(
                                        task,
                                        todayKey,
                                      )
                                    ? 'text-destructive'
                                    : 'text-muted-foreground',
                                )}
                              >
                                <CalendarDays aria-hidden="true" className="size-3" />
                                {describeTaskDue(task, todayKey)}
                              </span>
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.625rem] font-medium',
                                  task.priority === 'high'
                                    ? 'bg-warning/10 text-warning border-warning/20'
                                    : isTaskOverdue(
                                        task,
                                        todayKey,
                                      )
                                    ? 'bg-destructive/10 text-destructive border-destructive/20'
                                    : 'bg-primary/10 text-primary border-primary/20',
                                )}
                              >
                                {TASK_PRIORITY_LABEL[task.priority]}
                              </span>
                            </div>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </motion.ul>
                )}
              </motion.div>
            ) : null
          )}

          {groupConfigs.every((g) => g.count === 0) && (
            <div className="flex flex-col items-center gap-3 rounded-2xl bg-card-soft p-8 text-center">
              <Check className="size-8 text-success" strokeWidth={2} />
              <p className="font-medium text-foreground">Tidak ada task mendesak</p>
              <p className="text-sm text-muted-foreground">Kamu sudah mengurus semuanya hari ini</p>
            </div>
          )}
        </motion.div>

        <div className="border-t border-border p-4">
          <motion.button
            whileTap={reduceMotion ? undefined : { scale: 0.98 }}
            onClick={handleDismiss}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-card transition-colors"
          >
            <Check className="size-4" strokeWidth={2.5} />
            Mengerti
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  )
}