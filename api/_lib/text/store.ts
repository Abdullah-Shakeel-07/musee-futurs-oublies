/*
 * Per-profile state in Firestore:  profiles/{id}  +  profiles/{id}/events/{auto}
 * Without credentials (local dev) a per-instance memory copy is used instead.
 */
import { db, durable } from '../db.js'
import { isGuest } from '../profiles.js'
import type { Progress } from '../progress.js'

export { durable }
export const INITIAL_MEMORY = 15
export const MAX_MEMORY = 100
export const DECAY_STEP = 2
export const DECAY_MS = 30_000

export interface Entry {
  score: number
  at: number
}
export interface MuseumState {
  /** Saved copy of the website's progress (null until first saved) */
  progress: Progress | null
  /** Memory of each future exhibit, with the time of the last change */
  memory: Record<string, Entry>
  /** Restorations made from a terminal */
  restores: number
  /** The terminal's secret page (/journal) was read: unlocks the website's optional fragment */
  journalRead?: boolean
  updatedAt: number
}

const empty = (): MuseumState => ({ progress: null, memory: {}, restores: 0, updatedAt: 0 })
const g = globalThis as unknown as { __profiles?: Record<string, MuseumState> }
const local = () => (g.__profiles ??= {})

export async function loadState(profile: string): Promise<MuseumState> {
  if (isGuest(profile)) return empty() // a guest always starts from nothing and leaves nothing
  const ref = db()?.collection('profiles').doc(profile)
  if (ref) {
    try {
      const snap = await ref.get()
      if (snap.exists) return { ...empty(), ...(snap.data() as Partial<MuseumState>) }
      return empty()
    } catch {
      /* fall back to the in-memory copy */
    }
  }
  return (local()[profile] ??= empty())
}

export async function saveState(profile: string, state: MuseumState): Promise<void> {
  if (isGuest(profile)) return
  state.updatedAt = Date.now()
  local()[profile] = state
  try {
    await db()?.collection('profiles').doc(profile).set(state)
  } catch {
    /* memory copy still holds it */
  }
}

/** Append-only history (what happened, from the web or a terminal). */
export async function logEvent(profile: string, event: Record<string, unknown>): Promise<void> {
  if (isGuest(profile)) return
  try {
    await db()?.collection('profiles').doc(profile).collection('events').add({ ...event, at: Date.now() })
  } catch {
    /* history is best-effort */
  }
}

/** Memory of one future exhibit right now, with the same decay as the website. */
export function memoryOf(state: MuseumState, id: string, now = Date.now()): number {
  const e = state.memory[id]
  if (!e) return INITIAL_MEMORY
  const steps = Math.floor((now - e.at) / DECAY_MS)
  // Never below the starting value, so a restored memory can't end up worse than an untouched one.
  return Math.max(INITIAL_MEMORY, e.score - steps * DECAY_STEP)
}

export function restoreMemory(
  state: MuseumState,
  id: string,
  amount: number,
  now = Date.now(),
): { before: number; after: number } {
  const before = memoryOf(state, id, now)
  const after = Math.min(MAX_MEMORY, before + amount)
  state.memory[id] = { score: after, at: now }
  state.restores += 1
  return { before, after }
}
