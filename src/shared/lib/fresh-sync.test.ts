import { describe, expect, it } from 'vitest'
import { FRESH_SYNC_WINDOW_MS, isFreshFromDiscord } from './fresh-sync'

const now = new Date('2026-12-04T12:00:00.000Z')

function at(offsetMs: number): string {
  return new Date(now.getTime() + offsetMs).toISOString()
}

describe('isFreshFromDiscord', () => {
  it('accepts a discord write inside the window', () => {
    expect(isFreshFromDiscord('discord', at(-30_000), now)).toBe(true)
  })

  it('accepts the exact window edge', () => {
    expect(isFreshFromDiscord('discord', at(-FRESH_SYNC_WINDOW_MS), now)).toBe(true)
  })

  it('rejects a discord write older than the window', () => {
    expect(isFreshFromDiscord('discord', at(-FRESH_SYNC_WINDOW_MS - 1), now)).toBe(false)
  })

  it('rejects web writes and future stamps', () => {
    expect(isFreshFromDiscord('web', at(-1_000), now)).toBe(false)
    expect(isFreshFromDiscord('discord', at(5_000), now)).toBe(false)
  })

  it('rejects an unparseable timestamp', () => {
    expect(isFreshFromDiscord('discord', 'bukan-tanggal', now)).toBe(false)
  })
})