import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '@/shared/lib/utils'
import { springSnappy } from '@/shared/motion/presets'

type SpringCheckboxProps = {
  checked: boolean
  onChange: (checked: boolean) => void
  /** Names the task; the visible title is not a label for this control. */
  label: string
  className?: string
}

/**
 * The signature completion control: the box springs, the check draws itself,
 * and the row it belongs to slides to the "Selesai" group via `layout`.
 *
 * The button is 44px so the target is comfortable; the visual box inside is
 * 22px so the row still reads as a list, not a form.
 */
export function SpringCheckbox({ checked, onChange, label, className }: SpringCheckboxProps) {
  const reduceMotion = useReducedMotion()

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'group grid size-11 shrink-0 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
        className,
      )}
    >
      <span
        className={cn(
          'relative grid size-[1.375rem] place-items-center overflow-hidden rounded-[0.4375rem] border transition-colors duration-200',
          checked
            ? 'border-success text-success-foreground'
            : 'border-border-strong bg-card text-transparent group-hover:border-success/60',
        )}
      >
        <motion.span
          aria-hidden="true"
          className="absolute inset-0 bg-success"
          initial={false}
          animate={checked ? { scale: 1, opacity: 1 } : { scale: 0.5, opacity: 0 }}
          transition={reduceMotion ? { duration: 0 } : springSnappy}
        />
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="relative size-3.5">
          <motion.path
            d="M5 12.6 10 17.3 19 7"
            stroke="currentColor"
            strokeWidth={2.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
            transition={
              reduceMotion
                ? { duration: 0 }
                : {
                    pathLength: { duration: 0.26, ease: [0.22, 1, 0.36, 1] },
                    opacity: { duration: 0.12 },
                  }
            }
          />
        </svg>
      </span>
    </button>
  )
}
