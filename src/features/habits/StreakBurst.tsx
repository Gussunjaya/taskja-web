import { motion, useReducedMotion } from 'framer-motion'

/**
 * A short celebratory pop for a check-in. Positions are fixed, so the burst is
 * deterministic; the parent replays it by changing its `key`. Under reduced
 * motion nothing renders — the streak still updates, just without the sparkle.
 * `variant="milestone"` doubles the particles and adds a second ring for the
 * streaks worth celebrating (see `MILESTONE_STREAKS`).
 */
const PARTICLES = [
  { angle: -90, distance: 24 },
  { angle: -145, distance: 20 },
  { angle: -35, distance: 21 },
  { angle: 172, distance: 23 },
  { angle: 12, distance: 20 },
  { angle: 55, distance: 17 },
  { angle: -120, distance: 26 },
  { angle: -60, distance: 25 },
  { angle: 155, distance: 24 },
  { angle: 90, distance: 22 },
  { angle: 35, distance: 21 },
  { angle: -10, distance: 19 },
] as const

const DEFAULT_PARTICLE_COUNT = 6

const RADIANS = Math.PI / 180

type StreakBurstProps = {
  variant?: 'default' | 'milestone'
  className?: string
}

export function StreakBurst({ variant = 'default', className }: StreakBurstProps) {
  const reduceMotion = useReducedMotion()
  if (reduceMotion) return null

  const milestone = variant === 'milestone'
  const particles = milestone ? PARTICLES : PARTICLES.slice(0, DEFAULT_PARTICLE_COUNT)

  return (
    <span aria-hidden="true" className={className}>
      <motion.span
        initial={{ scale: 0.3, opacity: 0.5 }}
        animate={{ scale: 1.7, opacity: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="absolute inset-0 rounded-full border-2 border-current"
      />
      {milestone ? (
        <motion.span
          initial={{ scale: 0.3, opacity: 0.45 }}
          animate={{ scale: 2.3, opacity: 0 }}
          transition={{ duration: 0.72, ease: 'easeOut' }}
          className="absolute inset-0 rounded-full border border-current"
        />
      ) : null}
      {particles.map((particle, index) => (
        <motion.span
          key={index}
          initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
          animate={{
            x: Math.cos(particle.angle * RADIANS) * particle.distance,
            y: Math.sin(particle.angle * RADIANS) * particle.distance,
            scale: 1,
            opacity: [1, 1, 0],
          }}
          transition={{ duration: 0.62, ease: 'easeOut', times: [0, 0.45, 1] }}
          className="absolute left-1/2 top-1/2 -ml-0.5 -mt-0.5 size-1 rounded-full bg-current"
        />
      ))}
    </span>
  )
}
