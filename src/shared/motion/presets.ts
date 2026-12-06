import type { Transition, Variants } from 'framer-motion'

/**
 * Centralised motion vocabulary. Components must import these instead of
 * inlining spring numbers, so the whole product feels like one object.
 *
 * Every export here has at least one live consumer; unused presets are deleted
 * rather than left to rot (AGENTS.md §2, no leftovers).
 */
export const springSnappy: Transition = {
  type: 'spring',
  stiffness: 500,
  damping: 24,
  mass: 0.8,
}

export const springSoft: Transition = {
  type: 'spring',
  stiffness: 300,
  damping: 30,
  mass: 0.9,
}

export const springDrawer: Transition = {
  type: 'spring',
  stiffness: 320,
  damping: 32,
  mass: 0.9,
}

export const easeOutSoft: Transition = {
  duration: 0.28,
  ease: [0.22, 1, 0.36, 1],
}

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: easeOutSoft },
}

export const staggerChildren: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.055, delayChildren: 0.02 },
  },
}

export const listItem: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: easeOutSoft },
  exit: { opacity: 0, scale: 0.985, transition: { duration: 0.15 } },
}

export const iconMorph: Variants = {
  initial: { opacity: 0, rotate: -60, scale: 0.6 },
  animate: { opacity: 1, rotate: 0, scale: 1, transition: springSnappy },
  exit: { opacity: 0, rotate: 60, scale: 0.6, transition: { duration: 0.16 } },
}
