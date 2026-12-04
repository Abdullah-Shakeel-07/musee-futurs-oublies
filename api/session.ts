/*
 * The "login": pick one of the two profiles, no password.
 *   GET    /api/session            → { profile }
 *   POST   /api/session {profile}  → sets the cookie
 *   DELETE /api/session            → back to the profile picker
 */
import { PROFILES, clearCookie, isProfileId, json, limited, profileOf, setCookie } from './_lib/profiles.js'

export function GET(request: Request): Response {
  return json({ profile: profileOf(request) })
}

export async function POST(request: Request): Promise<Response> {
  if (limited(request)) return json({ error: 'rate_limited' }, 429)
  const body = (await request.json().catch(() => null)) as { profile?: unknown } | null
  if (!isProfileId(body?.profile)) return json({ error: 'unknown_profile', allowed: PROFILES.map((p) => p.id) }, 400)
  return json({ profile: body.profile }, 200, { 'Set-Cookie': setCookie(body.profile) })
}

export function DELETE(): Response {
  return json({ profile: null }, 200, { 'Set-Cookie': clearCookie() })
}
