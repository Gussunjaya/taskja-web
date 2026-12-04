import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '@/shared/lib/utils'
import { springSnappy } from '@/shared/motion/presets'

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'] as const

type RollingCounterProps = {
  value: number
  /** Spoken after the value, e.g. `hari beruntun`. */
  label?: string
  className?: string
}

/**
 * Odometer digits that roll up when the number grows. The visible digits are
 * decorative; a single `sr-only` live region carries the value so a streak
 * update is announced once, not once per digit.
 */
export function RollingCounter({ value, label, className }: RollingCounterProps) {
  const reduceMotion = useReducedMotion()
  const text = String(value)

  return (
    <span className={cn('tabular inline-flex items-baseline leading-none', className)}>
      <span aria-hidden="true" className="inline-flex leading-none">
        {Array.from(text).map((char, index) =>
          /[0-9]/.test(char) ? (
            <span
              key={`${text.length}-${index}`}
              className="relative inline-block h-[1em] w-[0.62em] overflow-hidden"
            >
              <motion.span
                initial={false}
                animate={{ y: `-${char}em` }}
                transition={reduceMotion ? { duration: 0 } : springSnappy}
                className="absolute inset-x-0 top-0 flex flex-col items-center leading-none"
              >
                {DIGITS.map((digit) => (
                  <span key={digit} className="flex h-[1em] items-center justify-center leading-none">
                    {digit}
                  </span>
                ))}
              </motion.span>
            </span>
          ) : (
            <span key={`${text.length}-${index}`} className="inline-block">
              {char}
            </span>
          ),
        )}
      </span>
      <span className="sr-only" aria-live="polite">
        {label ? `${value} ${label}` : value}
      </span>
    </span>
  )
}
