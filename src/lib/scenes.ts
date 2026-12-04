/*
 * Moving through the story: scene changes (with a veil so the swap is hidden),
 * stations, the vault, the exit portal and "start over".
 */
import { EXHIBITS } from '../data/exhibits'
import { STRINGS } from '../i18n'
import { END_YEAR, NOW_YEAR, RAIL_MIN_Z, START_YEAR, yearToZ } from '../three/layout'
import { cine, resetCine } from '../three/cine'
import { clearFocus, flyToStation, nav, railTo } from '../three/nav'
import { useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'
import { getStation } from '../data/stations'
import type { Scene } from '../types'
import { scrollToElement } from './navigate'
import { isExitOpen } from './progress'
import { stopTour } from './tour'
import { systemPrefersReducedMotion } from './webgl'

const t = () => STRINGS[useMuseumStore.getState().language]
export const calmMotion = () =>
  useMuseumStore.getState().reducedMotion || systemPrefersReducedMotion()

let switching = false

/** Fades to a veil, swaps the scene while it is opaque, then fades back. */
export function goScene(next: Scene, veil: 'dark' | 'light' = 'dark') {
  if (switching) return
  switching = true
  useUiStore.setState({ veil })
  window.setTimeout(
    () => {
      stopTour()
      useMuseumStore.getState().setScene(next)
      useUiStore.setState({ landed: true, panel: null, openId: null, focusedId: null })
      resetCine()
      nav.exiting = false
      useUiStore.getState().announce(t().sceneAnnounce(t().sceneNames[next]), true)
      // let the new scene build and render a few frames under the veil before revealing it
      const reveal = () => {
        useUiStore.setState({ veil: null })
        switching = false
      }
      requestAnimationFrame(() => requestAnimationFrame(() => window.setTimeout(reveal, calmMotion() ? 0 : 300)))
    },
    calmMotion() ? 90 : 600,
  )
}

/**
 * Moves to the next story step INSIDE the same connected 3D place (entrance → stairs → lobby):
 * no veil, no reset — the camera simply glides on to its next target.
 */
export function enterScene(next: Scene) {
  const s = useMuseumStore.getState()
  if (s.scene === next) return
  stopTour()
  s.setScene(next)
  useUiStore.setState({ landed: true, panel: null, openId: null, focusedId: null })
  useUiStore.getState().announce(t().sceneAnnounce(t().sceneNames[next]), true)
}

/** Opens a station's panel (3D: the camera flies to it first). */
export function openStation(id: string) {
  const st = getStation(id)
  if (!st) return
  const ui = useUiStore.getState()
  if (ui.view === '3d') flyToStation(id)
  ui.setPanel(st.panel)
}

export function closePanel() {
  useUiStore.getState().setPanel(null)
  clearFocus() // the camera glides back onto the rail
}

/** Called by the vault panel (demo button, visitor pass — and, later, the Cyber Escape). */
export function unlockVaultFlow() {
  const ui = useUiStore.getState()
  useMuseumStore.getState().unlockVault()
  ui.setPanel(null)
  ui.announce(t().vaultUnlocking, true)
  if (ui.view === '3d' && !calmMotion()) cine.vaultOpening = true // LobbyScene plays it, then enters the hall
  else goScene('hall', 'light')
}

/** The visitor's choice to leave through the exit portal. */
export function leaveMuseum() {
  const ui = useUiStore.getState()
  if (!isExitOpen()) {
    ui.announce(t().exitClosed)
    return
  }
  ui.setOpenId(null)
  ui.setPanel(null)
  if (ui.view === '3d' && !calmMotion()) {
    // the archive door at the back of the hall opens and the camera walks through (see HallRoom)
    stopTour()
    cine.archiveOpening = true
  } else {
    goScene('archive', 'dark')
  }
}

/** "Start over": wipes the visit and returns to the landing scene. */
export function resetAll() {
  stopTour()
  useMuseumStore.getState().resetVisit()
  resetCine()
  nav.exiting = false
  useUiStore.setState({ openId: null, focusedId: null, panel: null, landed: false, veil: null })
  useUiStore.getState().announce(t().resetDone)
}

/** Makes sure the visitor is in the main hall (links and map jumps). Returns the delay to wait. */
export function ensureHall(): number {
  const s = useMuseumStore.getState()
  if (useUiStore.getState().landed && s.scene === 'hall') return 0
  useMuseumStore.setState((m) => ({
    vaultUnlocked: true,
    introSeen: true,
    missions: { ...m.missions, vault: true },
  }))
  goScene('hall', 'dark')
  return 1400
}

/** Map jumps inside the hall (3D: along the rail / 2D: scroll). */
export function jumpTo(kind: 'plaza' | 'start' | 'now' | 'end') {
  const ui = useUiStore.getState()
  ui.setPanel(null)
  const delay = ensureHall()
  window.setTimeout(() => {
    if (useUiStore.getState().view === '3d') {
      const z = { plaza: RAIL_MIN_Z, start: yearToZ(START_YEAR), now: yearToZ(NOW_YEAR), end: yearToZ(END_YEAR) }[kind]
      railTo(z)
    } else {
      const id = { plaza: 'stations', start: 'exhibit-' + EXHIBITS[0].id, now: 'now-marker', end: 'exhibit-' + EXHIBITS[EXHIBITS.length - 1].id }[kind]
      scrollToElement(id)
    }
  }, delay)
}
