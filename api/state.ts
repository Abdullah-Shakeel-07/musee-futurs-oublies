/* GET /api/state — memory scores of the current profile (cookie, ?profile= or the default). */
import { DEFAULT_PROFILE, json, profileOf } from './_lib/profiles.js'
import { loadState, memoryOf } from './_lib/text/store.js'

export async function GET(request: Request): Promise<Response> {
  const profile = profileOf(request) ?? DEFAULT_PROFILE
  const state = await loadState(profile)
  const memory = Object.fromEntries(Object.keys(state.memory).map((id) => [id, memoryOf(state, id)]))
  return json({ profile, memory, restores: state.restores, at: Date.now() })
}
