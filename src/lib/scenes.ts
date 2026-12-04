/*
 * Moving through the story: scene changes (with a veil so the swap is hidden),
 * stations, the vault, the exit portal and "start over".
 */
import { EXHIBITS } from '../data/exhibits'
import { STRINGS } from '../i18n'
import { END_YEAR, NOW_YEAR, RAIL_MIN_Z, START_YEAR, yearToZ } from '../three/layout'
import { burstApi } from '../three/burst'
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

/** Time the current scene change started (0 = none). A change never blocks the next one for more than 2 s. */
let switching = 0

/** Fades to a veil, swaps the scene while it is opaque, then fades back. */
export function goScene(next: Scene, veil: 'dark' | 'light' = 'dark') {
  if (switching && performance.now() - switching < 2000) return
  switching = performance.now()
  useUiStore.setState({ veil })
  window.setTimeout(
    () => {
      try {
        stopTour()
        useMuseumStore.getState().setScene(next)
        useUiStore.setState({ landed: true, panel: null, echoOpen: false, openId: null, focusedId: null, settingsOpen: false, howOpen: false })
        resetCine()
        nav.exiting = false
        useUiStore.getState().announce(t().sceneAnnounce(t().sceneNames[next]), true)
      } finally {
        // whatever happens, the veil lifts and the next scene change is allowed
        window.setTimeout(() => {
          useUiStore.setState({ veil: null })
          switching = 0
        }, 80)
      }
    },
    calmMotion() ? 90 : 450,
  )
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
  if (ui.view === '3d' && !calmMotion()) {
    cine.vaultOpening = true // LobbyScene plays it, then enters the hall
    // safety net: if the animation cannot finish (hidden tab, 3D lost…), enter the hall anyway
    window.setTimeout(() => {
      if (!(useUiStore.getState().landed && useMuseumStore.getState().scene === 'hall')) goScene('hall', 'light')
    }, 6500)
  } else goScene('hall', 'light')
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
  const inArchive = () => useUiStore.getState().landed && useMuseumStore.getState().scene === 'archive'
  if (ui.view === '3d' && !calmMotion()) {
    if (nav.exiting) return // already flying through the portal
    stopTour()
    nav.exiting = true
    nav.exitT = 0
    burstApi.spawn(0, 2.6, -98.5, '#c4b5fd', 120)
    useUiStore.setState((s) => ({ portalPulse: s.portalPulse + 1 }))
    // safety net: if the 3D flight cannot finish (hidden tab, scene not drawn…), go anyway
    window.setTimeout(() => {
      if (!inArchive()) {
        nav.exiting = false
        goScene('archive', 'light')
      }
    }, 3500)
  } else {
    goScene('archive', 'light')
  }
}

/** "Start over": wipes the visit and returns to the landing scene. */
export function resetAll() {
  stopTour()
  useMuseumStore.getState().resetVisit()
  resetCine()
  nav.exiting = false
  useUiStore.setState({ openId: null, focusedId: null, panel: null, landed: false, veil: null, echoOpen: false, echoPulse: false, echoBubble: null, echoChat: [], explainedId: null, journeyNew: [], celebration: null, echoHintReadyAt: 0, archiveReread: null, archiveRevealed: false, howOpen: false })
  useUiStore.getState().announce(t().resetDone)
}

/** Makes sure the visitor is in the main hall (links and map jumps). Returns the delay to wait. */
export function ensureHall(): number {
  const s = useMuseumStore.getState()
  if (useUiStore.getState().landed && s.scene === 'hall') return 0
  useMuseumStore.setState((m) => ({
    vaultUnlocked: true,
    introSeen: true,
    fragmentsFound: m.fragmentsFound.includes('frag-vault') ? m.fragmentsFound : [...m.fragmentsFound, 'frag-vault'],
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

/** Settings escape hatch: back to the landing scene, progress kept ("Continue the visit" resumes). */
export function backToEntrance() {
  stopTour()
  resetCine()
  nav.exiting = false
  useUiStore.setState({ landed: false, panel: null, openId: null, focusedId: null, echoOpen: false, settingsOpen: false, veil: null })
  useUiStore.getState().announce(t().sceneAnnounce(t().sceneNames.entrance), true)
}

/** Settings / Journey escape hatch: straight to the Final Archive once it is open (otherwise says what is missing). */
export function goToArchive() {
  if (!isExitOpen()) {
    useUiStore.getState().announce(t().exitClosed)
    return
  }
  const here = useUiStore.getState().landed ? useMuseumStore.getState().scene : 'entrance'
  if (here === 'archive') return
  if (here === 'hall') leaveMuseum()
  else goScene('archive', 'light')
}
