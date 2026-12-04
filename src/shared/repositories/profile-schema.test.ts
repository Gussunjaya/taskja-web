import { describe, expect, it } from 'vitest'
import { profileSchema } from './profile-schema'

const profile = {
  displayName: 'Pemilik Taskja',
  email: 'owner@taskja.local',
  photoURL: null,
  theme: 'system' as const,
  timezone: 'Asia/Makassar' as const,
  createdAt: '2026-12-04T01:41:00.000Z',
  updatedAt: '2026-12-04T01:41:00.000Z',
}

describe('profileSchema', () => {
  it('accepts a full profile', () => {
    expect(profileSchema.parse(profile)).toEqual(profile)
  })

  it('requires a non-empty display name', () => {
    expect(profileSchema.safeParse({ ...profile, displayName: '  ' }).success).toBe(false)
  })

  it('rejects an invalid email', () => {
    expect(profileSchema.safeParse({ ...profile, email: 'bukan-email' }).success).toBe(false)
  })

  it('accepts an https photo and rejects http', () => {
    expect(profileSchema.safeParse({ ...profile, photoURL: 'https://example.com/a.png' }).success).toBe(true)
    expect(profileSchema.safeParse({ ...profile, photoURL: 'http://example.com/a.png' }).success).toBe(false)
  })

  it('rejects an unknown theme', () => {
    expect(profileSchema.safeParse({ ...profile, theme: 'sepia' }).success).toBe(false)
  })

  it('pins the timezone to Asia/Makassar', () => {
    expect(profileSchema.safeParse({ ...profile, timezone: 'Asia/Jakarta' }).success).toBe(false)
  })

  it('requires millisecond ISO timestamps', () => {
    expect(profileSchema.safeParse({ ...profile, updatedAt: '2026-12-04' }).success).toBe(false)
  })
})
