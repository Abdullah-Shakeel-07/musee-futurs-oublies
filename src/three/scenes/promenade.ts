/*
 * The promenade: the walkway through the hall, and where the visitor stands on it.
 * Plain mutable state (read every frame by the camera, written by the input handlers).
 */
import * as THREE from 'three'
import { ARCHIVE_DOOR, MACHINES, PLINTHS, WALK, deckY } from './arrivalLayout'

const DIV = 40
const pts = WALK.map(([x, z]) => new THREE.Vector3(x, 0, z))
export const walkCurve = new THREE.CatmullRomCurve3(pts, false, 'centripetal')
walkCurve.arcLengthDivisions = (pts.length - 1) * DIV
const lengths = walkCurve.getLengths((pts.length - 1) * DIV)
/** Length of the walkway (units). */
export const WALK_LEN = lengths[lengths.length - 1]

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/** Point on the walkway (local to the hall) at distance s, on the deck. */
export function pointAt(s: number, out = new THREE.Vector3()) {
  walkCurve.getPointAt(clamp(s / WALK_LEN, 0, 1), out)
  out.y = deckY(out.z)
  return out
}

/** Distance along the walkway of the point nearest to (x, z). */
function nearestS(x: number, z: number) {
  let best = 0
  let bestD = Infinity
  const p = new THREE.Vector3()
  for (let i = 0; i <= 400; i++) {
    const s = (i / 400) * WALK_LEN
    pointAt(s, p)
    const d = (p.x - x) ** 2 + (p.z - z) ** 2
    if (d < bestD) {
      bestD = d
      best = s
    }
  }
  return best
}

export interface Stop {
  id: string
  /** distance along the walkway where it is seen best */
  s: number
  /** what the eye goes to (local to the hall) */
  x: number
  y: number
  z: number
}
/** Everything worth stopping for, in walking order. */
export const STOPS: Stop[] = [
  ...Object.entries(PLINTHS).map(([id, p]) => ({ id, s: lengths[p.stop * DIV], x: p.x, y: 1.55, z: p.z })),
  ...Object.entries(MACHINES).map(([id, m]) => ({ id, s: nearestS(m.x, m.z), x: m.x, y: 1.3, z: m.z })),
  { id: 'door', s: WALK_LEN, x: ARCHIVE_DOOR.x, y: 2.3, z: ARCHIVE_DOOR.z },
].sort((a, b) => a.s - b.s)
export const STOP_BY_ID: Record<string, Stop> = Object.fromEntries(STOPS.map((s) => [s.id, s]))

export function nearestStop(s: number) {
  let best: Stop | null = null
  for (const st of STOPS) if (!best || Math.abs(st.s - s) < Math.abs(best.s - s)) best = st
  return best
}

export const walk = {
  /** current (smoothed) and target distance along the walkway */
  s: 0,
  target: 0,
  vs: { v: 0 },
  /** looking around: yaw added to where the walk would look (radians, + = left) */
  yaw: 0,
  /** seconds since the last walking input (after a pause the walk settles on the nearest stop) */
  idle: 9,
  keys: { fwd: false, back: false, left: false, right: false },
}

export function walkBy(ds: number) {
  walk.target = clamp(walk.target + ds, 0, WALK_LEN)
  walk.idle = 0
}

export function lookBy(dyaw: number) {
  walk.yaw = clamp(walk.yaw + dyaw, -2.8, 2.8)
}

export function resetWalk() {
  walk.s = walk.target = 0
  walk.vs.v = 0
  walk.yaw = 0
  walk.idle = 9
  walk.keys.fwd = walk.keys.back = walk.keys.left = walk.keys.right = false
}
