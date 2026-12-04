/* GET /api/profiles — the two hardcoded profiles for the login screen. */
import { PROFILES, json, profileOf } from './_lib/profiles.js'

export function GET(request: Request): Response {
  return json({ profiles: PROFILES, current: profileOf(request) })
}
