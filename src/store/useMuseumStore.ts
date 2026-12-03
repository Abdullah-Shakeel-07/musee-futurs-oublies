/*
 * Museum state. Persisted to localStorage via zustand's persist middleware.
 * To move to Supabase later, replace the `storage` option below (or the
 * actions) — components only talk to this hook.
 */
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { EXHIBITS } from '../data/exhibits'
import type { Exhibit, Lang } from '../types'

export const INITIAL_MEMORY = 15
export const MIN_MEMORY = 5
export const MAX_MEMORY = 100
export const DECAY_STEP = 2

const initialScores = (exhibits: Exhibit[]): Record<string, number> =>
  Object.fromEntries(
    exhibits.filter((e) => e.era === 'future').map((e) => [e.id, INITIAL_MEMORY]),
  )

interface MuseumState {
  language: Lang
  readableMode: boolean
  reducedMotion: boolean
  /** Memory score (0–100) per future exhibit id */
  memory: Record<string, number>
  /** Exhibits opened during this session (not persisted) */
  read: Record<string, boolean>
  /** One-time rewards already claimed this session, keyed like "read:<id>" (not persisted) */
  done: Record<string, boolean>
  chips: number
  donated: Exhibit[]

  setLanguage: (lang: Lang) => void
  setReadableMode: (on: boolean) => void
  setReducedMotion: (on: boolean) => void
  markRead: (id: string) => void
  markDone: (key: string) => void
  /** Raises a memory score (capped at 100) and rewards chips equal to the points gained. */
  restore: (id: string, amount: number) => void
  /** Every future exhibit fades by 2 points (never below 5). */
  decay: () => void
  addDonation: (exhibit: Exhibit) => void
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export const useMuseumStore = create<MuseumState>()(
  persist(
    (set) => ({
      language: 'fr',
      readableMode: false,
      reducedMotion: prefersReducedMotion(),
      memory: initialScores(EXHIBITS),
      read: {},
      done: {},
      chips: 0,
      donated: [],

      setLanguage: (language) => set({ language }),
      setReadableMode: (readableMode) => set({ readableMode }),
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      markRead: (id) => set((s) => ({ read: { ...s.read, [id]: true } })),
      markDone: (key) => set((s) => ({ done: { ...s.done, [key]: true } })),

      restore: (id, amount) =>
        set((s) => {
          const current = s.memory[id]
          if (current === undefined || amount <= 0) return s
          const next = Math.min(MAX_MEMORY, current + amount)
          return {
            memory: { ...s.memory, [id]: next },
            chips: s.chips + (next - current),
          }
        }),

      decay: () =>
        set((s) => ({
          memory: Object.fromEntries(
            Object.entries(s.memory).map(([id, v]) => [
              id,
              Math.max(MIN_MEMORY, v - DECAY_STEP),
            ]),
          ),
        })),

      addDonation: (exhibit) =>
        set((s) => ({
          donated: [...s.donated, { ...exhibit, donated: true }],
          memory:
            exhibit.era === 'future'
              ? { ...s.memory, [exhibit.id]: INITIAL_MEMORY }
              : s.memory,
        })),
    }),
    {
      name: 'musee-futurs-oublies',
      storage: createJSONStorage(() => localStorage),
      // `read` and `done` are session-only, so it is left out of persistence
      partialize: ({ read: _read, done: _done, ...rest }) => rest,
    },
  ),
)
