/*
 * Three hardcoded profiles, no passwords: pick one and go.
 *   test  — for our own testing
 *   final — what the jury sees (also the default for curl without a prefix)
 *   guest — try the museum without leaving a trace: nothing is stored, on the server or in the browser
 */
export const PROFILES = [
  { id: 'test', name: 'Test', label: { fr: 'Profil de test', en: 'Test profile' } },
  { id: 'final', name: 'Final', label: { fr: 'Profil final', en: 'Final profile' } },
  { id: 'guest', name: 'Guest', label: { fr: 'Invité · rien n’est enregistré', en: 'Guest · nothing is saved' } },
] as const

export type ProfileId = (typeof PROFILES)[number]['id']
export const DEFAULT_PROFILE: ProfileId = 'final'
export const COOKIE = 'museum_profile'

/** The guest never has stored state. */
export const isGuest = (id: string): boolean => id === 'guest'

export const isProfileId = (v: unknown): v is ProfileId => PROFILES.some((p) => p.id === v)

function cookieValue(request: Request, name: string): string | null {
  const raw = request.headers.get('cookie') ?? ''
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=')
    if (k === name) return decodeURIComponent(v.join('='))
  }
  return null
}

/** Profile of a browser request: cookie, else an explicit ?profile= / X-Profile header. */
export function profileOf(request: Request): ProfileId | null {
  const url = new URL(request.url)
  const candidates = [cookieValue(request, COOKIE), request.headers.get('x-profile'), url.searchParams.get('profile')]
  return (candidates.find(isProfileId) as ProfileId | undefined) ?? null
}

/** Guest = session cookie (gone when the browser closes); the others last a year. */
export const setCookie = (id: ProfileId): string =>
  `${COOKIE}=${id}; Path=/;${isGuest(id) ? '' : ' Max-Age=31536000;'} SameSite=Lax; HttpOnly; Secure`
export const clearCookie = (): string => `${COOKIE}=; Path=/; Max-Age=0; SameSite=Lax; HttpOnly; Secure`

export const json = (data: unknown, status = 200, headers: Record<string, string> = {}): Response =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } })

/** Tiny in-memory rate limit per IP (per function instance). */
const hits = new Map<string, { n: number; t: number }>()
export function limited(request: Request, max = 90, windowMs = 60_000): boolean {
  const ip = (request.headers.get('x-forwarded-for') ?? 'local').split(',')[0].trim()
  // one counter per visitor AND per endpoint: the progress polling must not use up the budget of /api/fakes or /api/echo
  let path = ''
  try {
    path = new URL(request.url).pathname
  } catch {
    // relative URL (tests): one shared bucket
  }
  const key = `${ip} ${path}`
  const now = Date.now()
  const h = hits.get(key)
  if (!h || now - h.t > windowMs) {
    hits.set(key, { n: 1, t: now })
    return false
  }
  h.n += 1
  return h.n > max
}
