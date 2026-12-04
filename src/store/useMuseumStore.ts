/*
 * Museum state. Persisted to localStorage via zustand's persist middleware.
 * To move to Supabase later, replace the `storage` option below (or the
 * actions) — components only talk to this hook.
 */
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { museumStorage } from '../lib/guest'
import { EXHIBITS } from '../data/exhibits'
import type { Activity, Exhibit, Lang, ProgressContext, Scene, Stage } from '../types'

export const INITIAL_MEMORY = 15
export const MIN_MEMORY = 5
export const MAX_MEMORY = 100
export const DECAY_STEP = 2
/** Memory chips: a small currency earned across the museum (see earnChips) */
export const START_CHIPS = 3
export const FRAGMENT_CHIPS = 2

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
  /** Memory chips (spend 2 on an instant ÉCHO hint, 3 to restore a faded exhibit, bet them at the Salon) */
  chips: number
  /** Future exhibits reconnected to the past exhibit they were born from (persisted) */
  connections: string[]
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
  /** Narrative fragments found (ids from lib/narrative) */
  fragmentsFound: string[]
  stage: Stage
  currentActivity: Activity | null
  currentPuzzleId?: string
  hintsUsed: Record<string, number>
  lastDiscoveryId?: string
  /** Optional first name typed on the entrance ('' = default) */
  playerName: string
  /** ÉCHO has greeted the visitor (first line shown) */
  echoGreeted: boolean
  /** Stations of the Journey bar the visitor has already been to (id → true) */
  seen: Record<string, boolean>
  /** No proactive ÉCHO bubbles */
  echoSilent: boolean

  markSeen: (id: string) => void
  setLanguage: (lang: Lang) => void
  setReadableMode: (on: boolean) => void
  setReducedMotion: (on: boolean) => void
  markRead: (id: string) => void
  markDone: (key: string) => void
  /** Raises a memory score (capped at 100). */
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
  /** Records a fragment. Returns true if it was not found before. */
  addFragment: (id: string) => boolean
  setStage: (stage: Stage) => void
  setActivity: (a: Activity | null, puzzleId?: string) => void
  useHint: (puzzleId: string) => void
  setPlayerName: (name: string) => void
  earnChips: (n: number) => void
  /** Spends chips; returns false (and spends nothing) if there are not enough. */
  spendChips: (n: number) => boolean
  /** Records a reconnected exhibit (+1 chip). Returns true if it was new. */
  addConnection: (id: string) => boolean
  setEchoGreeted: (v: boolean) => void
  setEchoSilent: (v: boolean) => void
  /** Wipes progress (scores, chips, donations, visits) but keeps settings. */
  resetVisit: () => void
}

/** Stage implied by a scene ('archive' is set when the final door is open, see lib/progress). */
export const stageForScene = (scene: Scene): Stage =>
  scene === 'entrance' || scene === 'stairs' ? 'awakening' : scene === 'archive' ? 'archive' : scene === 'outro' ? 'outro' : 'exploration'

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export const useMuseumStore = create<MuseumState>()(
  persist(
    (set, get) => ({
      language: 'fr',
      readableMode: false,
      reducedMotion: prefersReducedMotion(),
      memory: initialScores(EXHIBITS),
      read: {},
      done: {},
      chips: START_CHIPS,
      connections: [],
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
      fragmentsFound: [],
      stage: 'awakening',
      currentActivity: null,
      currentPuzzleId: undefined,
      hintsUsed: {},
      lastDiscoveryId: undefined,
      playerName: '',
      echoGreeted: false,
      seen: {},
      echoSilent: false,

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
      setScene: (scene) => set({ scene, stage: stageForScene(scene) }),
      unlockVault: () => set({ vaultUnlocked: true }),
      setIntroSeen: (introSeen) => set({ introSeen }),
      setOutroSeen: (outroSeen) => set({ outroSeen }),
      addFragment: (id) => {
        if (get().fragmentsFound.includes(id)) return false
        set((s) => ({ fragmentsFound: [...s.fragmentsFound, id], lastDiscoveryId: id, chips: s.chips + FRAGMENT_CHIPS }))
        return true
      },
      setStage: (stage) => set((s) => (s.stage === stage ? s : { stage })),
      setActivity: (currentActivity, currentPuzzleId) =>
        set((s) =>
          s.currentActivity === currentActivity && s.currentPuzzleId === currentPuzzleId
            ? s
            : { currentActivity, currentPuzzleId },
        ),
      useHint: (puzzleId) =>
        set((s) => ({ hintsUsed: { ...s.hintsUsed, [puzzleId]: (s.hintsUsed[puzzleId] ?? 0) + 1 } })),
      setPlayerName: (playerName) => set({ playerName: playerName.trim().slice(0, 24) }),
      earnChips: (n) => set((s) => ({ chips: s.chips + Math.max(0, Math.floor(n)) })),
      spendChips: (n) => {
        if (n > get().chips) return false
        set((s) => ({ chips: s.chips - n }))
        return true
      },
      addConnection: (id) => {
        if (get().connections.includes(id)) return false
        set((s) => ({ connections: [...s.connections, id], chips: s.chips + 1 }))
        return true
      },
      setEchoGreeted: (echoGreeted) => set({ echoGreeted }),
      markSeen: (id) => set((s) => (s.seen[id] ? s : { seen: { ...s.seen, [id]: true } })),
      setEchoSilent: (echoSilent) => set({ echoSilent }),
      resetVisit: () =>
        set({
          memory: initialScores(EXHIBITS),
          chips: START_CHIPS,
          connections: [],
          donated: [],
          visited: {},
          restoredIds: {},
          timeSpent: 0,
          celebrated: false,
          scene: 'entrance',
          vaultUnlocked: false,
          introSeen: false,
          outroSeen: false,
          fragmentsFound: [],
          stage: 'awakening',
          currentActivity: null,
          currentPuzzleId: undefined,
          hintsUsed: {},
          lastDiscoveryId: undefined,
          playerName: '',
          echoGreeted: false,
          seen: {},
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
      storage: createJSONStorage(museumStorage),
      // `read` and `done` are session-only, so it is left out of persistence
      partialize: ({ read: _read, done: _done, ...rest }) => rest,
    },
  ),
)

/** Everything the AI companion may know about the visit (read-only snapshot). */
export function getProgressContext(): ProgressContext {
  const s = useMuseumStore.getState()
  return {
    stage: s.stage,
    currentActivity: s.currentActivity,
    currentPuzzleId: s.currentPuzzleId,
    fragmentsFound: [...s.fragmentsFound],
    hintsUsed: { ...s.hintsUsed },
    lastDiscoveryId: s.lastDiscoveryId,
    playerName: s.playerName,
  }
}
