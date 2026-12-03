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
export const RAIL_MIN_Z = 30 // the hall plaza (stations) lies in front of the gallery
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

export const ROOM_ICONS: Record<Room, string> = {
  health: '🧬',
  space: '🚀',
  planet: '🌍',
  digital: '💻',
  society: '🤝',
}

/**
 * Chronological order, alternating walls, never overlapping on the same wall.
 * Donated exhibits are placed afterwards on the emptier wall, so adding one
 * never moves the existing frames.
 */
export function layoutExhibits(list: Exhibit[]): Placed[] {
  const byYear = (a: Exhibit, b: Exhibit) => a.year - b.year || a.id.localeCompare(b.id)
  const base = list.filter((e) => !e.donated).sort(byYear)
  const extra = list.filter((e) => e.donated).sort(byYear)
  const lastZ = { '-1': Infinity, '1': Infinity }
  const out: Placed[] = base.map((exhibit, index) => {
    const side: -1 | 1 = index % 2 === 0 ? -1 : 1
    let z = yearToZ(exhibit.year)
    const prev = lastZ[String(side) as '-1' | '1']
    if (z > prev - MIN_GAP) z = prev - MIN_GAP
    lastZ[String(side) as '-1' | '1'] = z
    return { exhibit, x: side * WALL_X, z, side, index }
  })

  for (const exhibit of extra) {
    let z = yearToZ(exhibit.year)
    const nearest = (side: -1 | 1) =>
      Math.min(Infinity, ...out.filter((p) => p.side === side).map((p) => Math.abs(p.z - z)))
    const side: -1 | 1 = nearest(-1) >= nearest(1) ? -1 : 1
    for (let guard = 0; guard < 40 && out.some((p) => p.side === side && Math.abs(p.z - z) < MIN_GAP); guard++) {
      z -= 0.5 // slide down the corridor until there is room
    }
    z = Math.max(z, CORRIDOR_END + 4)
    out.push({ exhibit, x: side * WALL_X, z, side, index: 0 })
  }
  return out
    .sort((a, b) => b.z - a.z || a.exhibit.id.localeCompare(b.exhibit.id))
    .map((p, index) => ({ ...p, index }))
}
