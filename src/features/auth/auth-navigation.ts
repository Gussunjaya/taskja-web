/**
 * Where to send the user back to after sign-in.
 *
 * Only an internal path survives: anything that could point at another origin
 * (`//evil.example`, `/\evil.example`, an absolute URL) falls back to `/`.
 */
export function readReturnPath(state: unknown): string {
  if (typeof state !== 'object' || state === null) return '/'

  const from = (state as { from?: unknown }).from
  if (typeof from !== 'object' || from === null) return '/'

  const { pathname, search } = from as { pathname?: unknown; search?: unknown }
  if (typeof pathname !== 'string') return '/'
  if (!pathname.startsWith('/') || pathname.startsWith('//') || pathname.startsWith('/\\')) return '/'

  const suffix = typeof search === 'string' && search.startsWith('?') ? search : ''
  return `${pathname}${suffix}`
}