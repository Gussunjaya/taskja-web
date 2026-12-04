import { Monitor, Moon, Sun } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import type { Theme } from '@/shared/store/use-ui-store'
import { useTheme } from '@/shared/theme/theme-context'

const OPTIONS: Array<{ value: Theme; label: string; description: string; icon: LucideIcon }> = [
  { value: 'light', label: 'Terang', description: 'Kanvas hangat, kartu putih.', icon: Sun },
  { value: 'dark', label: 'Gelap', description: 'Arang hangat, bukan hitam pekat.', icon: Moon },
  { value: 'system', label: 'Sistem', description: 'Mengikuti pengaturan perangkat.', icon: Monitor },
]

export function ThemeSelector() {
  const { theme, resolvedTheme, setTheme } = useTheme()

  return (
    <fieldset className="mt-4">
      <legend className="sr-only">Tema tampilan</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {OPTIONS.map((option) => {
          const Icon = option.icon
          const isChecked = theme === option.value
          const isResolved = theme === 'system' && resolvedTheme === option.value

          return (
            <label
              key={option.value}
              className={cn(
                'relative flex cursor-pointer flex-col gap-1.5 rounded-2xl border p-3.5 transition-colors duration-200',
                isChecked
                  ? 'border-primary/40 bg-primary-soft'
                  : 'border-border bg-card hover:bg-muted/50',
              )}
            >
              <input
                type="radio"
                name="theme"
                value={option.value}
                checked={isChecked}
                onChange={() => setTheme(option.value)}
                className="peer sr-only"
              />
              <span
                className={cn(
                  'flex items-center gap-2 text-[0.8125rem] font-semibold',
                  isChecked ? 'text-primary' : 'text-foreground',
                )}
              >
                <Icon aria-hidden="true" className="size-4" />
                {option.label}
                {isResolved ? (
                  <span className="ml-auto text-[0.625rem] font-medium text-primary">aktif</span>
                ) : null}
              </span>
              <span className="text-[0.75rem] leading-snug text-muted-foreground">
                {option.description}
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-2xl peer-focus-visible:ring-2 peer-focus-visible:ring-ring/60"
              />
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
