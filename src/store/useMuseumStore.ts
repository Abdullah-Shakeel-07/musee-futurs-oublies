/*
 * Museum state. Persisted to localStorage via zustand's persist middleware.
 * To move to Supabase later, replace the `storage` option below (or the
 * actions) — components only talk to this hook.
 */
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { EXHIBITS } from '../data/exhibits'
import type { Exhibit, Lang, Scene } from '../types'

export const INITIAL_MEMORY = 15
export const MIN_MEMORY = 5
export const MAX_MEMORY = 100
export const DECAY_STEP = 2

const initialScores = (exhibits: Exhibit[]): Record<string, number> =>
  Object.fromEntries(
    // the story's own exhibits are always readable: the lore must never be hidden behind a fade
    exhibits.filter((e) => e.era === 'future').map((e) => [e.id, e.lore ? MAX_MEMORY : INITIAL_MEMORY]),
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
  /** Welcome screens already seen */
  onboarded: boolean
  /** Exhibits the visitor has actually looked at */
  visited: Record<string, boolean>
  /** Future exhibits that were restored at least once */
  restoredIds: Record<string, boolean>
  /** Total seconds spent in the museum */
  timeSpent: number
  /** The "future is saved" screen has been seen */
  celebrated: boolean
  // --- story ---
  scene: Scene
  vaultUnlocked: boolean
  introSeen: boolean
  outroSeen: boolean
  /** Found memory keys (and optional extras) */
  missions: Record<string, boolean>
  /** The precaution the visitor chose to carry back to 2026 */
  safeguard: string | null

  setLanguage: (lang: Lang) => void
  setReadableMode: (on: boolean) => void
  setReducedMotion: (on: boolean) => void
  markRead: (id: string) => void
  markDone: (key: string) => void
  /** Raises a memory score (capped at 100) and rewards chips equal to the points gained. */
  restore: (id: string, amount: number) => void
  /** One-time reward per session key (e.g. "listen:<id>"). Returns the points actually gained (0 if already claimed). */
  claimReward: (key: string, id: string, amount: number) => number
  /** Every future exhibit fades by 2 points (never below 5). */
  decay: () => void
  addDonation: (exhibit: Exhibit) => void
  setOnboarded: (v: boolean) => void
  markVisited: (id: string) => void
  addTime: (seconds: number) => void
  setCelebrated: (v: boolean) => void
  setScene: (scene: Scene) => void
  unlockVault: () => void
  setIntroSeen: (v: boolean) => void
  setOutroSeen: (v: boolean) => void
  setSafeguard: (id: string | null) => void
  /** Marks a mission as done. Returns true if it was not done before. */
  completeMission: (id: string) => boolean
  /** Wipes progress (scores, chips, donations, visits) but keeps settings. */
  resetVisit: () => void
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export const useMuseumStore = create<MuseumState>()(
  persist(
    (set, get) => ({
      language: 'en',
      readableMode: false,
      reducedMotion: prefersReducedMotion(),
      memory: initialScores(EXHIBITS),
      read: {},
      done: {},
      chips: 0,
      donated: [],
      onboarded: false,
      visited: {},
      restoredIds: {},
      timeSpent: 0,
      celebrated: false,
      scene: 'entrance',
      vaultUnlocked: false,
      introSeen: false,
      outroSeen: false,
      missions: {},
      safeguard: null,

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
            restoredIds: next > current ? { ...s.restoredIds, [id]: true } : s.restoredIds,
          }
        }),

      claimReward: (key, id, amount) => {
        if (get().done[key]) return 0
        const before = get().memory[id] ?? 0
        get().markDone(key)
        get().restore(id, amount)
        return (get().memory[id] ?? 0) - before
      },

      decay: () =>
        set((s) => ({
          memory: Object.fromEntries(
            Object.entries(s.memory).map(([id, v]) => [
              id,
              Math.max(MIN_MEMORY, v - DECAY_STEP),
            ]),
          ),
        })),

      setOnboarded: (onboarded) => set({ onboarded }),
      markVisited: (id) => set((s) => (s.visited[id] ? s : { visited: { ...s.visited, [id]: true } })),
      addTime: (seconds) => set((s) => ({ timeSpent: s.timeSpent + seconds })),
      setCelebrated: (celebrated) => set({ celebrated }),
      setScene: (scene) => set({ scene }),
      unlockVault: () => set({ vaultUnlocked: true }),
      setIntroSeen: (introSeen) => set({ introSeen }),
      setOutroSeen: (outroSeen) => set({ outroSeen }),
      setSafeguard: (safeguard) => set({ safeguard }),
      completeMission: (id) => {
        if (get().missions[id]) return false
        set((s) => ({ missions: { ...s.missions, [id]: true } }))
        return true
      },
      resetVisit: () =>
        set({
          memory: initialScores(EXHIBITS),
          chips: 0,
          donated: [],
          visited: {},
          restoredIds: {},
          timeSpent: 0,
          celebrated: false,
          scene: 'entrance',
          vaultUnlocked: false,
          introSeen: false,
          outroSeen: false,
          missions: {},
          safeguard: null,
          read: {},
          done: {},
        }),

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
      // exhibits added since a visitor's last visit must still get a score
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<MuseumState>
        // the museum is English-only for now (French text is kept in the data and can come back)
        return { ...current, ...saved, language: 'en', memory: { ...current.memory, ...saved.memory } }
      },
    },
  ),
)
