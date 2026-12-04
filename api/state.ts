/*
 * GET /api/state — shared memory of the current profile (cookie, ?profile= or the default):
 * one score per future exhibit (site + terminal), the average and the terminal restore count.
 * The website shows these values next to its own so a restore made with curl is visible there.
 */
import { EXHIBITS } from '../src/data/exhibits.js'
import { DEFAULT_PROFILE, json, profileOf } from './_lib/profiles.js'
import { loadState, memoryOf } from './_lib/text/store.js'

export async function GET(request: Request): Promise<Response> {
  const profile = profileOf(request) ?? DEFAULT_PROFILE
  const state = await loadState(profile)
  const memory = Object.fromEntries(EXHIBITS.filter((e) => e.era === 'future').map((e) => [e.id, Math.round(memoryOf(state, e.id))]))
  const values = Object.values(memory)
  const average = values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0
  return json({ profile, memory, average, restores: state.restores, at: Date.now() })
}
