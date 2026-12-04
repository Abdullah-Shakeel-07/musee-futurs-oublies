import { create } from 'zustand'
import { systemPrefersReducedMotion, webglAvailable } from '../lib/webgl'
import type { EchoResponse, EchoIntent } from '../lib/contracts'
import type { PanelId, Room } from './../types'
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
  // --- guided tour (works in both views) ---
  tourActive: boolean
  tourPaused: boolean
  tourIndex: number
  tourTotal: number
  /** Exhibit currently being visited */
  tourId: string | null
  /** Bumped each time the tour crosses the 2026 portal (triggers the portal effect) */
  portalPulse: number
  // --- donations ---
  donateOpen: boolean
  onboardingOpen: boolean
  settingsOpen: boolean
  /** Open dialog from a 3D object / 2D button (vault, stations, journal, map…) */
  panel: PanelId | null
  /** The visitor has pressed Enter / Continue on the landing scene this session */
  landed: boolean
  /** Scene-change fade: null = clear, otherwise the colour of the veil */
  veil: 'dark' | 'light' | null
  /** Mission just completed (drives the little celebration) */
  celebration: { id: string; n: number } | null
  // --- ÉCHO (AI companion) ---
  echoOpen: boolean
  /** The 3D view stopped (crash or lost WebGL): the 2D view shows a short explanation */
  glLost: boolean
  /** The "How does ÉCHO work?" page, shown inside the museum (so nothing resets) */
  howOpen: boolean
  /** Journey stations just discovered (drives the "New!" badge) */
  journeyNew: string[]
  /** The core pulses: ÉCHO has something to say (player stuck, new discovery) */
  echoPulse: boolean
  /** One short bubble above the device */
  echoBubble: { text: string; n: number; ms: number } | null
  /** Conversation (session only) */
  echoChat: EchoEntry[]
  /** Time (ms) from which the next free ÉCHO hint is available; before that a hint costs 2 chips */
  echoHintReadyAt: number
  /** Discovery ÉCHO already explained (hides the "Explain" button) */
  explainedId: string | null
  /** Final Archive: fragment currently being reread (set by the 3D cards or the buttons) */
  archiveReread: string | null
  /** Final Archive: the right answer was given (the reveal is playing or done) */
  archiveRevealed: boolean
  setArchiveRevealed: (v: boolean) => void
  setArchiveReread: (id: string | null) => void
  /** Fragment to highlight when the Journal opens from an ÉCHO source chip */
  journalFocusId: string | null
  /** Exhibit that was just donated (drives the appear effect) */
  freshId: string | null
  setDonateOpen: (open: boolean) => void
  setOnboardingOpen: (open: boolean) => void
  setSettingsOpen: (open: boolean) => void
  setPanel: (p: PanelId | null) => void
  setView: (v: View) => void
  setFilter: (f: RoomFilter) => void
  setHighlight: (id: string | null) => void
  announce: (msg: string, quiet?: boolean) => void
  setOpenId: (id: string | null) => void
  setSound: (on: boolean) => void
}

/** One line of the ÉCHO conversation */
export interface EchoEntry {
  id: number
  role: 'user' | 'assistant'
  text: string
  /** assistant only */
  meta?: EchoResponse
  /** assistant only: the question to resend if the visitor wants the spoiler */
  retry?: { intent: EchoIntent; question: string }
}

let n = 0

/**
 * True while a blocking dialog is open (3D controls stand still).
 * ÉCHO is not one: it is a side drawer (it can be minimised) and the museum stays usable around it.
 */
export const isModalOpen = (s: {
  donateOpen: boolean
  onboardingOpen: boolean
  settingsOpen: boolean
  panel: PanelId | null
  echoOpen?: boolean
  howOpen?: boolean
}) => s.donateOpen || s.onboardingOpen || s.settingsOpen || s.panel !== null || !!s.howOpen

/** 3D by default — unless WebGL is missing or the visitor prefers reduced motion. */
const initialView = (): View =>
  webglAvailable() &&
  !(useMuseumStore.getState().reducedMotion || systemPrefersReducedMotion())
    ? '3d'
    : '2d'

/** The 3D view failed: switch to the 2D view (same store, so nothing is lost) and explain why. */
export const fallbackTo2d = () =>
  useUiStore.setState({ view: '2d', glLost: true, openId: null, focusedId: null, panel: null })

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
  tourActive: false,
  tourPaused: false,
  tourIndex: 0,
  tourTotal: 0,
  tourId: null,
  portalPulse: 0,
  donateOpen: false,
  onboardingOpen: false,
  settingsOpen: false,
  panel: null,
  landed: false,
  veil: null,
  celebration: null,
  echoOpen: false,
  glLost: false,
  howOpen: false,
  journeyNew: [],
  echoPulse: false,
  echoBubble: null,
  echoChat: [],
  echoHintReadyAt: 0,
  explainedId: null,
  journalFocusId: null,
  archiveReread: null,
  archiveRevealed: false,
  setArchiveRevealed: (archiveRevealed) => set({ archiveRevealed }),
  setArchiveReread: (archiveReread) => set({ archiveReread }),
  freshId: null,
  setDonateOpen: (donateOpen) => set({ donateOpen }),
  setOnboardingOpen: (onboardingOpen) => set({ onboardingOpen }),
  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
  setPanel: (panel) => set({ panel }),
  setView: (view) => set({ view, openId: null, focusedId: null, ...(view === '3d' ? { glLost: false } : {}) }),
  setFilter: (filter) => set({ filter }),
  setHighlight: (highlightId) => set({ highlightId }),
  // The invisible suffix lets screen readers re-announce an identical message
  announce: (msg, quiet = false) => set({ announcement: msg + (n++ % 2 ? '​' : ''), quiet }),
  setOpenId: (openId) => set({ openId }),
  setSound: (sound) => set({ sound }),
}))
