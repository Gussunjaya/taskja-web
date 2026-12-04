import { describe, expect, it } from 'vitest'
import { sendDiscordTestPing } from './discord-ping'

describe('sendDiscordTestPing', () => {
  it('resolves a preview result with a non-empty request id', async () => {
    const result = await sendDiscordTestPing()
    expect(result.preview).toBe(true)
    expect(result.requestId.length).toBeGreaterThan(0)
  })
})
