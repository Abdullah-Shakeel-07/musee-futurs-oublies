/* The diorama palette and the shared (cached) materials and geometries. */
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

/**
 * The museum palette.
 * - Deep violet #211936: backgrounds and atmospheric spaces.
 * - Purple #48316F: environment and architecture (with a few shades for depth).
 * - Lavender #A78BFA: soft accents, labels.
 * - Cyan #35D8D0: technology, portals, interactive elements.
 * - Amber #FFAD63: important objects, clues and warnings.
 */
export const PAL = {
  night: '#211936',
  fog: '#211936',
  ground: '#2c2148',
  concrete: '#3b2b5e',
  concreteLight: '#54407f',
  wall: '#48316F',
  wallDark: '#33244f',
  trim: '#6a52a6',
  lavender: '#A78BFA',
  metal: '#2a1f43',
  metalLight: '#4c3d70',
  cyan: '#35D8D0',
  amber: '#FFAD63',
  /** warnings use amber too: kept as an alias so old props stay on-palette */
  red: '#FFAD63',
  leaf: '#3a2a62',
}

/* ---------------------------------------------------------------- caches */

const mats = new Map<string, THREE.Material>()

/** Matte painted surface (shared per colour). */
export function matte(color: string, flat = true): THREE.MeshStandardMaterial {
  const key = `m:${color}:${flat}`
  let m = mats.get(key) as THREE.MeshStandardMaterial | undefined
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0.08, flatShading: flat })
    mats.set(key, m)
  }
  return m
}

/** Painted metal: a touch smoother than concrete. */
export function metal(color: string): THREE.MeshStandardMaterial {
  const key = `metal:${color}`
  let m = mats.get(key) as THREE.MeshStandardMaterial | undefined
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.45, flatShading: true })
    mats.set(key, m)
  }
  return m
}

/** A small light source (screens, lamps, LEDs). Not affected by lighting, no bloom needed. */
export function lamp(color: string): THREE.MeshBasicMaterial {
  const key = `lamp:${color}`
  let m = mats.get(key) as THREE.MeshBasicMaterial | undefined
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color })
    mats.set(key, m)
  }
  return m
}

const geos = new Map<string, THREE.BufferGeometry>()

/** Beveled box geometry, shared per size. */
export function bevel(w: number, h: number, d: number, r = 0.06): THREE.BufferGeometry {
  const key = `${w}:${h}:${d}:${r}`
  let g = geos.get(key)
  if (!g) {
    g = new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2))
    geos.set(key, g)
  }
  return g
}

