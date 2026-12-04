import { useEffect } from 'react'
import { useActiveScene } from '../hooks/useActiveScene'
import { useT } from '../i18n'
import { useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'
import { openEcho } from './echoSignals'
import { archiveOpenFor } from './storyRules'
import { goScene, goToArchive, jumpTo, openStation } from './scenes'

/** The seven stops of the visit, in story order. */
export type JourneyId = 'vault' | 'gallery' | 'wall' | 'salon' | 'terminal' | 'echo' | 'archive'
export type JourneyState = 'locked' | 'found' | 'done'

export interface JourneyStop {
  id: JourneyId
  icon: string
  /** the fragment that completes it (ÉCHO and the archive use their own rule) */
  fragment?: string
}

export const JOURNEY: JourneyStop[] = [
  { id: 'vault', icon: '🔐', fragment: 'frag-vault' },
  { id: 'gallery', icon: '🖼️', fragment: 'frag-gallery' },
  { id: 'wall', icon: '🧱', fragment: 'frag-wall' },
  { id: 'salon', icon: '🎰', fragment: 'frag-salon' },
  { id: 'terminal', icon: '💻', fragment: 'frag-terminal' },
  { id: 'echo', icon: '◉' },
  { id: 'archive', icon: '🌌' },
]

export function journeyStates(
  seen: Record<string, boolean>,
  found: string[],
  finished: boolean,
): Record<JourneyId, JourneyState> {
  const out = {} as Record<JourneyId, JourneyState>
  for (const s of JOURNEY) {
    const done = s.fragment ? found.includes(s.fragment) : s.id === 'echo' ? !!seen['echo-asked'] : finished
    // the Archive door counts as discovered as soon as it is open (so its icon can be clicked)
    out[s.id] = done ? 'done' : seen[s.id] || (s.id === 'archive' && archiveOpenFor(found)) ? 'found' : 'locked'
  }
  return out
}

/** Takes the visitor to a discovered stop (or opens it in the 2D view). */
export function flyToJourney(id: JourneyId) {
  const ui = useUiStore.getState()
  const inHall = () => useUiStore.getState().landed && useMuseumStore.getState().scene === 'hall'
  const needHall = (go: () => void) => {
    ui.setPanel(null)
    if (inHall()) return go()
    goScene('hall', 'light')
    window.setTimeout(go, 1500)
  }
  switch (id) {
    case 'vault':
      return ui.setPanel('vault')
    case 'echo':
      return openEcho()
    case 'gallery':
      return needHall(() => jumpTo('start'))
    case 'wall':
    case 'salon':
    case 'terminal':
      return needHall(() => openStation(id))
    case 'archive':
      ui.setPanel(null)
      return goToArchive() // says what is missing when the door is still closed
  }
}

/** Marks a stop as discovered the first time the visitor goes there, and raises the "New!" badge. */
export function useJourneyTracker() {
  const t = useT()
  const scene = useActiveScene()
  const panel = useUiStore((s) => s.panel)
  const echoOpen = useUiStore((s) => s.echoOpen)
  const openId = useUiStore((s) => s.openId)
  const found = useMuseumStore((s) => s.fragmentsFound)

  useEffect(() => {
    const here: JourneyId[] = []
    if (scene === 'lobby' || panel === 'vault') here.push('vault')
    if (panel === 'wall' || panel === 'salon' || panel === 'terminal') here.push(panel)
    if (echoOpen) here.push('echo')
    if (openId && scene === 'hall') here.push('gallery')
    if (scene === 'archive') here.push('archive')
    for (const s of JOURNEY) if (s.fragment && found.includes(s.fragment)) here.push(s.id)
    const m = useMuseumStore.getState()
    for (const id of here) {
      if (m.seen[id]) continue
      m.markSeen(id)
      // a stop already completed (restored progress) is not "new"
      const frag = JOURNEY.find((s) => s.id === id)?.fragment
      if (!frag || !found.includes(frag)) {
        useUiStore.setState((u) => ({ journeyNew: [...u.journeyNew, id] }))
        useUiStore.getState().announce(t.journey.newAnnounce(t.journey.stations[id].name))
        window.setTimeout(() => useUiStore.setState((u) => ({ journeyNew: u.journeyNew.filter((x) => x !== id) })), 9000)
      }
    }
  }, [scene, panel, echoOpen, openId, found, t])
}
