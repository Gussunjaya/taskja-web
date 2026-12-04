import { describe, expect, it } from 'vitest'
import { shouldNotifyBot, withWebOrigin } from './origin'

describe('shouldNotifyBot', () => {
  it('is true only for web writes', () => {
    expect(shouldNotifyBot('web')).toBe(true)
  })

  it('is false for bot writes, so the bot cannot notify itself', () => {
    expect(shouldNotifyBot('discord')).toBe(false)
  })

  it('is false for a missing origin', () => {
    expect(shouldNotifyBot(undefined)).toBe(false)
    expect(shouldNotifyBot(null)).toBe(false)
  })
})

describe('withWebOrigin', () => {
  const now = new Date('2026-12-04T01:41:00.000Z')

  it('stamps the web origin and a comparable ISO timestamp', () => {
    expect(withWebOrigin({ title: 'Rapikan backlog' }, now)).toEqual({
      title: 'Rapikan backlog',
      origin: 'web',
      updatedAt: '2026-12-04T01:41:00.000Z',
    })
  })

  it('overwrites a copied web origin rather than trusting it', () => {
    expect(withWebOrigin({ origin: 'web', updatedAt: '2020-01-01T00:00:00.000Z' }, now).updatedAt).toBe(
      '2026-12-04T01:41:00.000Z',
    )
  })

  it('refuses a payload that claims to be a bot write', () => {
    expect(() => withWebOrigin({ origin: 'discord' }, now)).toThrow(/discord/i)
  })

  it('does not mutate the input payload', () => {
    const input = { title: 'Tetap bersih' }
    withWebOrigin(input, now)
    expect(input).toEqual({ title: 'Tetap bersih' })
  })
})
