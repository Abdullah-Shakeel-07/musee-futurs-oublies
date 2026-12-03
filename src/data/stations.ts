/* Stations of the main hall (three-free, shared by the 3D scene, the 2D page and the map). */
import type { PanelId } from '../types'

export type StationId = 'wall' | 'salon' | 'terminal' | 'curator' | 'board'

export interface Station {
  id: StationId
  panel: PanelId
  icon: string
  color: string
  /** Position on the hall floor */
  x: number
  z: number
}

/** The hall plaza sits in front of the gallery corridor (which starts at z = 8). */
export const STATIONS: Station[] = [
  { id: 'wall', panel: 'wall', icon: '🕹️', color: '#ff6b9a', x: -8.2, z: 19 },
  { id: 'salon', panel: 'salon', icon: '🎰', color: '#ffc857', x: 8.2, z: 19 },
  { id: 'terminal', panel: 'terminal', icon: '🖥️', color: '#4ee08f', x: -6.2, z: 13 },
  { id: 'board', panel: 'board', icon: '🎯', color: '#7dd3fc', x: 6.2, z: 13 },
  { id: 'curator', panel: 'curator', icon: '🔮', color: '#c4b5fd', x: -2.4, z: 17.5 },
]

/** Where the camera stands to look at a station (and which way the station faces). */
export function stationView(s: Station) {
  const face = Math.atan2(0 - s.x, 30 - s.z) // facing the hall entrance
  return {
    face,
    cam: [s.x + Math.sin(face) * 4.4, 1.7, s.z + Math.cos(face) * 4.4] as const,
    look: [s.x, s.id === 'curator' ? 2.3 : 1.6, s.z] as const,
  }
}

export const getStation = (id: string) => STATIONS.find((s) => s.id === id)

/** The exit portal at the far end of the gallery */
export const EXIT_Z = -98.5
