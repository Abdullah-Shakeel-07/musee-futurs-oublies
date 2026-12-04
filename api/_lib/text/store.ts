/*
 * Shared state between the terminal and the website.
 * Firestore (project the-museum-of-forgotten-future) when FIREBASE_SERVICE_ACCOUNT
 * is set; otherwise a per-instance memory fallback (local dev, demos).
 */
export const INITIAL_MEMORY = 15
export const MIN_MEMORY = 5
export const MAX_MEMORY = 100
export const DECAY_STEP = 2
export const DECAY_MS = 30_000

export interface Entry {
  score: number
  at: number
}
export interface MuseumState {
  memory: Record<string, Entry>
  /** Total restorations made from a terminal */
  restores: number
}

import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'

const g = globalThis as unknown as { __museum?: MuseumState }
const raw = process.env.FIREBASE_SERVICE_ACCOUNT

/** Firestore document holding the terminal-side state (server access only). */
function doc() {
  if (!raw) return null
  try {
    const app = getApps()[0] ?? initializeApp({ credential: cert(JSON.parse(raw)) })
    return getFirestore(app).collection('museum').doc('terminal-state')
  } catch {
    return null
  }
}

export const durable = Boolean(raw)

export async function loadState(): Promise<MuseumState> {
  const ref = doc()
  if (ref) {
    try {
      const snap = await ref.get()
      if (snap.exists) return snap.data() as MuseumState
    } catch {
      /* fall through to the in-memory copy */
    }
  }
  return (g.__museum ??= { memory: {}, restores: 0 })
}

export async function saveState(state: MuseumState): Promise<void> {
  g.__museum = state
  try {
    await doc()?.set(state)
  } catch {
    /* memory copy still holds it */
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
