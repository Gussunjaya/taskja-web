import type { Transition, Variants } from 'framer-motion'

/**
 * Centralised motion vocabulary. Components must import these instead of
 * inlining spring numbers, so the whole product feels like one object.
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

export const springGentle: Transition = {
  type: 'spring',
  stiffness: 180,
  damping: 22,
  mass: 1,
}

export const springBounce: Transition = {
  type: 'spring',
  stiffness: 400,
  damping: 18,
  mass: 0.7,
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

export const floatGentle: Variants = {
  initial: { y: 0 },
  animate: {
    y: [-2, 2, -2],
    transition: {
      duration: 3,
      ease: 'easeInOut',
      repeat: Infinity,
      repeatType: 'loop',
    },
  },
}

export const hoverLift: Variants = {
  initial: { scale: 1, y: 0 },
  hover: {
    scale: 1.015,
    y: -3,
    transition: springGentle,
  },
  tap: {
    scale: 0.985,
    transition: { duration: 0.08 },
  },
}

export const pressScale: Variants = {
  initial: { scale: 1 },
  tap: { scale: 0.97, transition: { duration: 0.06 } },
}

export const shimmer: Variants = {
  initial: { backgroundPosition: '200% 0' },
  animate: {
    backgroundPosition: '-200% 0',
    transition: { duration: 1.8, ease: 'linear', repeat: Infinity },
  },
}
