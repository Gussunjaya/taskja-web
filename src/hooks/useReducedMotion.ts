import { useEffect, useState } from 'react'

function getReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function useReducedMotion() {
  const [isReducedMotion, setIsReducedMotion] = useState(getReducedMotion)

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handler = (e: MediaQueryListEvent) => setIsReducedMotion(e.matches)
    mediaQuery.addEventListener?.('change', handler)
    return () => mediaQuery.removeEventListener?.('change', handler)
  }, [])

  return isReducedMotion
}

function getHasSeenIntro(key: string): boolean {
  if (typeof window === 'undefined') return false
  return !!sessionStorage.getItem(key)
}

export function useIntroGuard(key = 'taskja-intro-shown') {
  const [hasSeenIntro, setHasSeenIntro] = useState(() => getHasSeenIntro(key))

  useEffect(() => {
    const seen = sessionStorage.getItem(key)
    if (seen !== hasSeenIntro.toString()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sync with external storage
      setHasSeenIntro(!!seen)
    }
  }, [key, hasSeenIntro])

  const markIntroSeen = () => {
    sessionStorage.setItem(key, 'true')
    setHasSeenIntro(true)
  }

  const resetIntro = () => {
    sessionStorage.removeItem(key)
    setHasSeenIntro(false)
  }

  return { hasSeenIntro, markIntroSeen, resetIntro }
}