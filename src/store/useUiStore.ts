import { create } from 'zustand'
import type { Room } from './../types'

export type RoomFilter = Room | 'all'

interface UiState {
  filter: RoomFilter
  highlightId: string | null
  /** Text read out by the aria-live region */
  announcement: string
  setFilter: (f: RoomFilter) => void
  setHighlight: (id: string | null) => void
  announce: (msg: string) => void
}

let n = 0

export const useUiStore = create<UiState>()((set) => ({
  filter: 'all',
  highlightId: null,
  announcement: '',
  setFilter: (filter) => set({ filter }),
  setHighlight: (highlightId) => set({ highlightId }),
  // The invisible suffix lets screen readers re-announce an identical message
  announce: (msg) => set({ announcement: msg + (n++ % 2 ? '​' : '') }),
}))
