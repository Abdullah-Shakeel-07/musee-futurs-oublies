/* Geometry of the connected arrival world (entrance → stairwell → lobby), shared by the scenes and the camera. */
import * as THREE from 'three'

export const LOBBY_Y = -14.5
export const TOP = 0.5 // floor level just inside the door
export const SX = -4.6 // stairwell centre (the lobby's back-left corner)
export const SZ = -3.6
export const P = 1.6 // half side of the square path the steps follow
export const SW = 1.3 // stair width
export const RISE = 0.3
export const RUN = 0.5
export const N = Math.round((TOP - LOBBY_Y) / RISE)
export const SIDE = 2 * P
export const U0 = 0.3 // where the path starts on the first side

// corners: front-right → front-left → back-left → back-right (front and right are cut away)
export const CORNERS: [number, number][] = [
  [P, P],
  [-P, P],
  [-P, -P],
  [P, -P],
]
export const DIRS: [number, number][] = [
  [-1, 0],
  [0, -1],
  [1, 0],
  [0, 1],
]

/** Point on the square path, `u` along it. Returns x, z and the side index. */
export function pathAt(u: number): [number, number, number] {
  const k = Math.floor(u / SIDE) % 4
  const t = u % SIDE
  return [SX + CORNERS[k][0] + DIRS[k][0] * t, SZ + CORNERS[k][1] + DIRS[k][1] * t, k]
}

/** Where someone walking down would be at progress s (0 = top, 1 = bottom): used by the camera. */
export function stairPoint(s: number, out = new THREE.Vector3()) {
  const [x, z] = pathAt(U0 + s * N * RUN)
  return out.set(x, TOP - s * (TOP - LOBBY_Y) + 1.2, z)
}

export const stepY = (i: number) => TOP - (i + 1) * RISE


/* the lobby room (local coordinates, floor at LOBBY_Y) */
export const W = 14 // room width (x)
export const D = 12 // room depth (z)
export const H = 6.2 // wall height
export const BACK = -D / 2
export const HATCH: [number, number, number] = [0, 2.5, BACK + 0.32]

/* the hall ("the promenade"), right behind the lobby's hatch (same floor level) */
export const HW = 16 // width (x)
export const HD = 30 // depth (z)
export const HH = 6.4 // wall height
export const HALL_Z = -6.55 - HD / 2 // world z of the hall's centre (its front wall touches the lobby's back wall)
export const BRIDGE_Z = 0.4 // the 2026 line, crossed by a small bridge
export const EYE = 2.2 // camera height above the walkway

/** Height of the raised walkway's deck at depth z (it humps over the 2026 line). */
export function deckY(z: number) {
  const d = Math.abs(z - BRIDGE_Z) / 2.6
  return 0.3 + (d < 1 ? 0.38 * Math.cos((d * Math.PI) / 2) ** 2 : 0)
}

/**
 * The walkway's centre line (local x, z), hatch → last door. It zig-zags so each turn brings the
 * next exhibit into view. Indices 1-3 and 5-7 are the exhibit stops, 4 is the bridge.
 */
export const WALK: [number, number][] = [
  [0, 13.8],
  [-1, 11],
  [1, 7.2],
  [-1, 3.4],
  [0, BRIDGE_Z],
  [1, -2.6],
  [-1, -6.4],
  [1, -10],
  [0, -11.4],
]

type XZR = { x: number; z: number; r: number }
const facing = (x: number, z: number, k: number): XZR => ({ x, z, r: Math.atan2(WALK[k][0] - x, WALK[k][1] - z) })
/** Exhibits on islands beside the walkway (local), and the walkway point each one is seen from. */
export const PLINTHS: Record<string, XZR & { stop: number }> = {
  'p2007-iphone': { ...facing(-4.2, 11, 1), stop: 1 },
  'p2016-alphago': { ...facing(4.2, 7.2, 2), stop: 2 },
  'p2020-alphafold': { ...facing(-4.2, 3.4, 3), stop: 3 },
  'f2033-mind': { ...facing(4.2, -2.6, 5), stop: 5 },
  'f2037-default': { ...facing(-4.2, -6.4, 6), stop: 6 },
  'f2045-quiet': { ...facing(4.2, -10, 7), stop: 7 },
}
/** The three installations (challenge stations), in alcoves just off the walkway. */
export const MACHINES: Record<string, XZR> = {
  wall: { x: 5.3, z: 10.6, r: -Math.PI / 2 },
  terminal: { x: -5.4, z: -3.6, r: Math.PI / 2 },
  salon: { x: 5.4, z: -6.5, r: -Math.PI / 2 },
}
export const ARCHIVE_DOOR = { x: 0, z: -HD / 2 + 0.3 }
