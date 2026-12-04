import { useUiStore } from '../store/useUiStore'

const wrong: Record<string, number> = {}

/**
 * Games call this on a wrong answer: after 2 wrong answers on the same puzzle ÉCHO's core
 * starts to pulse (no popup). `echoSolved` resets the counter.
 */
export function echoWrongAnswer(puzzleId: string) {
  wrong[puzzleId] = (wrong[puzzleId] ?? 0) + 1
  if (wrong[puzzleId] >= 2) useUiStore.setState({ echoPulse: true })
}

export function echoSolved(puzzleId: string) {
  delete wrong[puzzleId]
}

const GAME_PANELS = ['vault', 'wall', 'salon', 'terminal']

/** ÉCHO can open on top of a game dialog (the game keeps its state), but not on other dialogs. */
export function canOpenEcho(): boolean {
  const u = useUiStore.getState()
  if (u.echoOpen || u.howOpen || u.donateOpen || u.onboardingOpen || u.settingsOpen) return false
  return u.panel === null || GAME_PANELS.includes(u.panel)
}

export function openEcho() {
  if (!canOpenEcho()) return
  useUiStore.setState({ echoOpen: true, echoPulse: false, echoBubble: null })
}

export function closeEcho() {
  useUiStore.setState({ echoOpen: false })
}
