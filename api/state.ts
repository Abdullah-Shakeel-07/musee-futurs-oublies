/* Public JSON view of the terminal-side state, so the website can mirror it. */
import { loadState, memoryOf } from './_lib/text/store.js'

export async function GET(): Promise<Response> {
  const state = await loadState()
  const memory = Object.fromEntries(Object.keys(state.memory).map((id) => [id, memoryOf(state, id)]))
  return Response.json(
    { memory, restores: state.restores, at: Date.now() },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
