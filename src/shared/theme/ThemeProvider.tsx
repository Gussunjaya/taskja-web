import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useUiStore, type Theme } from '@/shared/store/use-ui-store'
import { ThemeContext, type ResolvedTheme, type ThemeContextValue } from './theme-context'

const DARK_QUERY = '(prefers-color-scheme: dark)'

/**
 * Keeps the <html> class, the browser color-scheme and the theme-color meta tag
 * in sync with the persisted preference. The inline script in index.html does the
 * first paint; this provider owns every change after hydration.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useUiStore((state) => state.theme)
  const setTheme = useUiStore((state) => state.setTheme)
  const [systemPrefersDark, setSystemPrefersDark] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(DARK_QUERY).matches,
  )

  useEffect(() => {
    const query = window.matchMedia(DARK_QUERY)
    const handleChange = (event: MediaQueryListEvent) => setSystemPrefersDark(event.matches)
    query.addEventListener('change', handleChange)
    return () => query.removeEventListener('change', handleChange)
  }, [])

  const resolvedTheme: ResolvedTheme =
    theme === 'system' ? (systemPrefersDark ? 'dark' : 'light') : theme

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', resolvedTheme === 'dark')
    root.style.colorScheme = resolvedTheme
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', resolvedTheme === 'dark' ? '#141311' : '#faf8f5')
  }, [resolvedTheme])

  const handleSetTheme = useCallback(
    (nextTheme: Theme) => {
      setTheme(nextTheme)
    },
    [setTheme],
  )

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, resolvedTheme, setTheme: handleSetTheme }),
    [theme, resolvedTheme, handleSetTheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
