/* Every exhibit has a shareable URL: https://site/#exhibit-<id> */
import { EXHIBITS } from '../data/exhibits'
import { useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'
import { flyToExhibit, nav, skipIntro } from '../three/nav'
import { scrollToElement } from './navigate'

export const HASH_PREFIX = '#exhibit-'

export const exhibitExists = (id: string) =>
  [...EXHIBITS, ...useMuseumStore.getState().donated].some((e) => e.id === id)

/** The exhibit id in the current URL hash, if it is a known one. */
export function idFromHash(hash: string = window.location.hash): string | null {
  if (!hash.startsWith(HASH_PREFIX)) return null
  try {
    const id = decodeURIComponent(hash.slice(HASH_PREFIX.length))
    return exhibitExists(id) ? id : null
  } catch {
    return null
  }
}

export const exhibitUrl = (id: string) =>
  `${window.location.origin}${window.location.pathname}${HASH_PREFIX}${encodeURIComponent(id)}`

/** Reflects the current exhibit in the address bar (no history entry, no hashchange). */
export function setHash(id: string | null) {
  const base = window.location.pathname + window.location.search
  window.history.replaceState(null, '', id ? `${base}${HASH_PREFIX}${encodeURIComponent(id)}` : base)
}

/** The link the visitor arrived with (read once, before anything rewrites the hash). */
export const initialDeepLink: string | null = typeof window === 'undefined' ? null : idFromHash()

/** Takes the visitor to an exhibit from a link, in whichever view is active. */
export function openFromLink(id: string) {
  const ui = useUiStore.getState()
  ui.setFilter('all')
  if (ui.view === '3d') {
    if (!nav.introDone) skipIntro()
    window.setTimeout(() => {
      flyToExhibit(id)
      useUiStore.getState().setOpenId(id)
    }, nav.introDone ? 0 : 400)
  } else {
    window.setTimeout(() => {
      if (!scrollToElement(`exhibit-${id}`)) return
      ui.setHighlight(id)
      window.setTimeout(() => useUiStore.getState().setHighlight(null), 2500)
    }, 150)
  }
}
