/*
 * Keeps the signed-in profile's progress on the server (Firestore, via /api/progress).
 * The browser still plays from the local store; changes are pushed in the background
 * and terminal-side changes (curl restores) are pulled back.
 */
import { EXHIBITS } from '../data/exhibits'
import { INITIAL_MEMORY, MAX_MEMORY, useMuseumStore } from '../store/useMuseumStore'
import { isGuestMode, setGuestMode } from './guest'
import { loadProgress, saveProgress, type ProfileId } from './profileApi'

const DATA_KEYS = [
  'language', 'readableMode', 'reducedMotion', 'memory', 'chips', 'donated', 'onboarded', 'visited',
  'restoredIds', 'timeSpent', 'celebrated', 'scene', 'vaultUnlocked', 'introSeen', 'outroSeen',
  'fragmentsFound', 'stage', 'currentActivity', 'currentPuzzleId', 'hintsUsed', 'lastDiscoveryId',
  'playerName', 'echoGreeted', 'echoSilent', 'seen',
] as const

const OWNER_KEY = 'musee-last-profile'
const PUSH_DELAY_MS = 1500
const PULL_MS = 10_000

const snapshot = () => {
  const s = useMuseumStore.getState() as unknown as Record<string, unknown>
  return Object.fromEntries(DATA_KEYS.map((k) => [k, s[k]]))
}

const defaultMemory = () =>
  Object.fromEntries(EXHIBITS.filter((e) => e.era === 'future').map((e) => [e.id, INITIAL_MEMORY]))

/** Loads the profile's progress into the store (or uploads this browser's progress if the server has none). */
export async function hydrate(profile: ProfileId): Promise<boolean> {
  const server = await loadProgress()
  if (!server) return false
  setGuestMode(profile === 'guest')
  const store = useMuseumStore.getState()
  if (profile === 'guest') {
    // A guest always starts from a blank museum; nothing is read from or written to the server.
    store.resetVisit()
    return true
  }
  if (server.progress) {
    store.resetVisit()
    useMuseumStore.setState({
      ...(server.progress as object),
      memory: { ...defaultMemory(), ...server.memory },
    })
  } else {
    const owner = localStorage.getItem(OWNER_KEY)
    if (owner && owner !== profile) store.resetVisit() // another profile's data: start fresh
    await saveProgress(snapshot(), false)
  }
  localStorage.setItem(OWNER_KEY, profile)
  return true
}

let timer: number | undefined
let pullNow: (() => Promise<void>) | null = null

/** Pulls the server's memory into the store right now (a restore made in the in-site terminal shows immediately). */
export const refreshFromServer = async (): Promise<void> => {
  await pullNow?.()
}
let last = { fragments: 0, time: 0 }

/** Pushes the current progress now. A shrinking progress means "Reset my visit". */
export async function flush(keepalive = false) {
  if (isGuestMode()) return
  window.clearTimeout(timer)
  timer = undefined
  const snap = snapshot()
  const frags = (snap.fragmentsFound as string[]).length
  const time = snap.timeSpent as number
  const reset = frags < last.fragments || time < last.time
  last = { fragments: frags, time }
  await saveProgress(snap, reset, keepalive)
}

/** Starts background sync; returns a cleanup function. */
export function startSync(): () => void {
  if (isGuestMode()) return () => {} // guest: no push, no pull
  const s = snapshot()
  last = { fragments: (s.fragmentsFound as string[]).length, time: s.timeSpent as number }
  const unsubscribe = useMuseumStore.subscribe(() => {
    window.clearTimeout(timer)
    timer = window.setTimeout(() => void flush(), PUSH_DELAY_MS)
  })
  const onHide = () => document.visibilityState === 'hidden' && void flush(true)
  document.addEventListener('visibilitychange', onHide)
  window.addEventListener('pagehide', onHide as () => void)

  // Pull: a memory restored from a terminal shows here. Scores only ever go up.
  const pull = async () => {
    const server = await loadProgress()
    if (!server) return
    if (server.journalRead) useMuseumStore.getState().addFragment('frag-terminal') // read in the terminal: curl …/journal
    useMuseumStore.setState((st) => {
      let changed = false
      const memory = { ...st.memory }
      for (const [id, value] of Object.entries(server.memory)) {
        if (memory[id] !== undefined && value > memory[id]) {
          memory[id] = Math.min(MAX_MEMORY, value)
          changed = true
        }
      }
      return changed ? { memory } : st
    })
  }
  pullNow = pull
  void pull()
  const poll = window.setInterval(pull, PULL_MS)

  return () => {
    pullNow = null
    unsubscribe()
    window.clearTimeout(timer)
    window.clearInterval(poll)
    document.removeEventListener('visibilitychange', onHide)
    window.removeEventListener('pagehide', onHide as () => void)
  }
}
