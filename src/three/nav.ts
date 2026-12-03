/*
 * Camera "rail" state, shared between the 3D scene (reads it every frame) and
 * the HTML interface (writes it). Plain mutable object: no re-renders.
 * No `three` import here either.
 */
import { useUiStore } from '../store/useUiStore'
import { RAIL_MAX_Z, RAIL_MIN_Z, type Placed } from './layout'

export const nav = {
  /** Current (smoothed) and target position along the corridor */
  z: RAIL_MIN_Z,
  targetZ: RAIL_MIN_Z,
  introT: 0,
  introDone: false,
  /** true once the camera has finished flying to its target (written by the scene) */
  settled: false,
  focusId: null as string | null,
  placed: new Map<string, Placed>(),
  /** true while a pointer drag is in progress (so it is not taken for a click) */
  dragged: false,
  keys: { fwd: false, back: false },
  /** touch inertia after a swipe (m/s along the rail, negative = forward) */
  velocity: 0,
}

export const clampZ = (z: number) => Math.min(RAIL_MIN_Z, Math.max(RAIL_MAX_Z, z))

export function resetNav(skipIntro: boolean) {
  nav.z = nav.targetZ = RAIL_MIN_Z
  nav.introT = skipIntro ? 1 : 0
  nav.introDone = skipIntro
  nav.settled = false
  nav.focusId = null
  nav.keys.fwd = nav.keys.back = false
  nav.velocity = 0
}

export function clearFocus() {
  if (nav.focusId === null) return
  nav.focusId = null
  useUiStore.setState({ focusedId: null })
}

/** Move along the corridor by dz metres (negative = forward). */
export function railBy(dz: number) {
  clearFocus()
  nav.targetZ = clampZ(nav.targetZ + dz)
}

export function railTo(z: number) {
  clearFocus()
  nav.targetZ = clampZ(z)
}

/** Fly the camera to an exhibit's frame. */
export function flyToExhibit(id: string) {
  const p = nav.placed.get(id)
  if (!p) return
  nav.focusId = id
  nav.targetZ = clampZ(p.z)
  useUiStore.setState({ focusedId: id })
}

export function skipIntro() {
  nav.introT = 1
}
