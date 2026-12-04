/**
 * In-app navigation WITHOUT a page reload: the stores (scene, open panel, progress) live in
 * memory, so going to /echo or /404 and back must not rebuild them. A plain `<a href="/">` does.
 */
export function goTo(path: string) {
  if (window.location.pathname === path) return
  window.history.pushState({}, '', path)
  window.dispatchEvent(new PopStateEvent('popstate'))
}

/** Click handler for same-site links: modifier / middle clicks keep their normal new-tab behaviour. */
export function spaLink(path: string) {
  return (e: React.MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    goTo(path)
  }
}
