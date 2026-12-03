import { useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'
import { flyToExhibit } from '../three/nav'
import { setHash } from './deeplink'

/** Scrolls an element into view (instantly if motion is reduced) and focuses it. */
export function scrollToElement(domId: string): boolean {
  const el = document.getElementById(domId)
  if (!el) return false
  const calm =
    useMuseumStore.getState().reducedMotion ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' })
  el.focus({ preventScroll: true })
  return true
}

/** 2D: scrolls to an exhibit card and highlights it. 3D: flies the camera to its frame. */
export function goToExhibit(id: string) {
  const ui = useUiStore.getState()
  ui.setFilter('all') // make sure the card is not hidden by a room filter
  if (ui.view === '3d') {
    // 3D museum: fly the camera to the frame and show its card
    flyToExhibit(id)
    ui.setOpenId(id)
    return
  }
  window.setTimeout(() => {
    if (!scrollToElement(`exhibit-${id}`)) return
    setHash(id)
    ui.setHighlight(id)
    window.setTimeout(() => useUiStore.getState().setHighlight(null), 2500)
  }, 60)
}
