/*
 * The signed-in profile's saved progress.
 *   GET /api/progress  → { profile, progress|null, memory, restores, updatedAt }
 *   PUT /api/progress  { progress, reset? }  → merged and stored
 */
import { isGuest, json, limited, profileOf } from './_lib/profiles.js'
import { mergeProgress, sanitize } from './_lib/progress.js'
import { loadState, logEvent, memoryOf, saveState } from './_lib/text/store.js'

const scores = (state: Awaited<ReturnType<typeof loadState>>) =>
  Object.fromEntries(Object.keys(state.memory).map((id) => [id, memoryOf(state, id)]))

export async function GET(request: Request): Promise<Response> {
  const profile = profileOf(request)
  if (!profile) return json({ error: 'no_profile' }, 401)
  const state = await loadState(profile)
  return json({ profile, guest: isGuest(profile), progress: state.progress, memory: scores(state), restores: state.restores, journalRead: !!state.journalRead, updatedAt: state.updatedAt })
}

export async function PUT(request: Request): Promise<Response> {
  const profile = profileOf(request)
  if (!profile) return json({ error: 'no_profile' }, 401)
  if (limited(request, 120)) return json({ error: 'rate_limited' }, 429)
  if (Number(request.headers.get('content-length') ?? 0) > 60_000) return json({ error: 'too_large' }, 413)
  const body = (await request.json().catch(() => null)) as { progress?: unknown; reset?: unknown } | null
  const clean = sanitize(body?.progress)
  if (!clean) return json({ error: 'bad_payload' }, 400)
  const reset = body?.reset === true
  if (isGuest(profile)) return json({ ok: true, profile, stored: false, memory: {} }) // guests are never stored

  const state = await loadState(profile)
  const now = Date.now()
  const before = state.progress?.fragmentsFound?.length ?? 0
  state.progress = mergeProgress(state.progress, clean.progress, reset)
  if (reset) {
    state.memory = {}
    state.restores = 0
    state.journalRead = false
  }
  // Memory: keep the higher of what the browser and the server know (a terminal restore must not be lost).
  for (const [id, score] of Object.entries(clean.memory)) {
    const known = reset ? 0 : memoryOf(state, id, now)
    state.memory[id] = { score: Math.max(score, known), at: now }
  }
  await saveState(profile, state)

  const after = state.progress.fragmentsFound?.length ?? 0
  if (reset) await logEvent(profile, { type: 'reset', source: 'web' })
  else if (after > before) await logEvent(profile, { type: 'fragment', source: 'web', total: after })
  return json({ ok: true, profile, progress: state.progress, memory: scores(state), updatedAt: state.updatedAt })
}
