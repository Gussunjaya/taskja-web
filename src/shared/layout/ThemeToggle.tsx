import { AnimatePresence, motion } from 'framer-motion'
import { Moon, Sun } from 'lucide-react'
import { iconMorph } from '@/shared/motion/presets'
import { useTheme } from '@/shared/theme/theme-context'
import { Button } from '@/shared/ui/button'

/**
 * Signature interaction #4 — the icon morphs through a spring rotation, and the
 * label always states the action rather than the current state.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      className={className}
      aria-label={isDark ? 'Aktifkan tema terang' : 'Aktifkan tema gelap'}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
    >
      <span aria-hidden="true" className="relative grid size-4 place-items-center">
        <AnimatePresence initial={false} mode="wait">
          <motion.span
            key={isDark ? 'moon' : 'sun'}
            variants={iconMorph}
            initial="initial"
            animate="animate"
            exit="exit"
            className="grid place-items-center"
          >
            {isDark ? <Moon className="size-4" /> : <Sun className="size-4" />}
          </motion.span>
        </AnimatePresence>
      </span>
    </Button>
  )
}
