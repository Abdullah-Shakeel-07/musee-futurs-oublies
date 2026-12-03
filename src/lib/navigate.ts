import { useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'

/** Scrolls to an exhibit card, focuses it and highlights it for a moment. */
export function goToExhibit(id: string) {
  const ui = useUiStore.getState()
  ui.setFilter('all') // make sure the card is not hidden by a room filter
  window.setTimeout(() => {
    const el = document.getElementById(`exhibit-${id}`)
    if (!el) return
    const calm =
      useMuseumStore.getState().reducedMotion ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' })
    el.focus({ preventScroll: true })
    ui.setHighlight(id)
    window.setTimeout(() => useUiStore.getState().setHighlight(null), 2500)
  }, 60)
}
