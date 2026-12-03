import { create } from 'zustand'
import { systemPrefersReducedMotion, webglAvailable } from '../lib/webgl'
import type { Room } from './../types'
import { useMuseumStore } from './useMuseumStore'

export type RoomFilter = Room | 'all'
export type View = '3d' | '2d'

interface UiState {
  view: View
  filter: RoomFilter
  highlightId: string | null
  /** Text read out by the aria-live region */
  announcement: string
  /** quiet announcements are read by screen readers but not shown as a toast */
  quiet: boolean
  // --- 3D museum ---
  /** Exhibit whose card is open in the 3D overlay */
  openId: string | null
  /** Exhibit the 3D camera is facing (hover/keyboard focus/click) */
  focusedId: string | null
  currentYear: number
  introDone: boolean
  sound: boolean
  setView: (v: View) => void
  setFilter: (f: RoomFilter) => void
  setHighlight: (id: string | null) => void
  announce: (msg: string, quiet?: boolean) => void
  setOpenId: (id: string | null) => void
  setSound: (on: boolean) => void
}

let n = 0

/** 3D by default — unless WebGL is missing or the visitor prefers reduced motion. */
const initialView = (): View =>
  webglAvailable() &&
  !(useMuseumStore.getState().reducedMotion || systemPrefersReducedMotion())
    ? '3d'
    : '2d'

export const useUiStore = create<UiState>()((set) => ({
  view: initialView(),
  filter: 'all',
  highlightId: null,
  announcement: '',
  quiet: false,
  openId: null,
  focusedId: null,
  currentYear: 2006,
  introDone: false,
  sound: false,
  setView: (view) => set({ view, openId: null, focusedId: null, sound: false }),
  setFilter: (filter) => set({ filter }),
  setHighlight: (highlightId) => set({ highlightId }),
  // The invisible suffix lets screen readers re-announce an identical message
  announce: (msg) => set({ announcement: msg + (n++ % 2 ? '​' : '') }),
  setOpenId: (openId) => set({ openId }),
  setSound: (sound) => set({ sound }),
}))
