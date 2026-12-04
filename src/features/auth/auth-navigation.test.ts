import { describe, expect, it } from 'vitest'
import { readReturnPath } from './auth-navigation'

describe('readReturnPath', () => {
  it('keeps an internal path with its query string', () => {
    expect(readReturnPath({ from: { pathname: '/tasks', search: '?filter=high' } })).toBe(
      '/tasks?filter=high',
    )
  })

  it('falls back to the root without a location state', () => {
    expect(readReturnPath(undefined)).toBe('/')
    expect(readReturnPath({})).toBe('/')
    expect(readReturnPath({ from: '/tasks' })).toBe('/')
  })

  it('refuses protocol-relative and backslash paths', () => {
    expect(readReturnPath({ from: { pathname: '//evil.example' } })).toBe('/')
    expect(readReturnPath({ from: { pathname: '/\\evil.example' } })).toBe('/')
  })

  it('refuses absolute URLs and non-path strings', () => {
    expect(readReturnPath({ from: { pathname: 'https://evil.example' } })).toBe('/')
    expect(readReturnPath({ from: { pathname: 'tasks' } })).toBe('/')
  })

  it('drops a search string that is not a query', () => {
    expect(readReturnPath({ from: { pathname: '/habits', search: 'nope' } })).toBe('/habits')
  })
})