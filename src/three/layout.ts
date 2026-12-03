/* Geometry of the museum. No `three` import here, so the main bundle stays light. */
import type { Exhibit, Room } from '../types'

export const START_YEAR = 2006
export const NOW_YEAR = 2026
export const END_YEAR = 2046
export const METERS_PER_YEAR = 4.5

export const FRAME_W = 3
export const FRAME_H = 2.2
export const FRAME_Y = 2.0
export const WALL_X = 4.2
export const MIN_GAP = 3.8

export const yearToZ = (y: number) => -(y - START_YEAR) * METERS_PER_YEAR
export const zToYear = (z: number) => START_YEAR - z / METERS_PER_YEAR

export const CORRIDOR_START = 8
export const CORRIDOR_END = yearToZ(END_YEAR) - 12
export const RAIL_MIN_Z = 2
export const RAIL_MAX_Z = yearToZ(END_YEAR) - 3

export const ROOM_COLORS: Record<Room, string> = {
  health: '#ff6b9a',
  space: '#6c8cff',
  planet: '#4ee08f',
  digital: '#38e1ff',
  society: '#ffc857',
}

export interface Placed {
  exhibit: Exhibit
  x: number
  z: number
  /** -1 = left wall, 1 = right wall */
  side: -1 | 1
  index: number
}

/** Chronological order, alternating walls, never overlapping on the same wall. */
export function layoutExhibits(list: Exhibit[]): Placed[] {
  const sorted = [...list].sort((a, b) => a.year - b.year || a.id.localeCompare(b.id))
  const lastZ = { '-1': Infinity, '1': Infinity }
  return sorted.map((exhibit, index) => {
    const side: -1 | 1 = index % 2 === 0 ? -1 : 1
    let z = yearToZ(exhibit.year)
    const prev = lastZ[String(side) as '-1' | '1']
    if (z > prev - MIN_GAP) z = prev - MIN_GAP
    lastZ[String(side) as '-1' | '1'] = z
    return { exhibit, x: side * WALL_X, z, side, index }
  })
}
