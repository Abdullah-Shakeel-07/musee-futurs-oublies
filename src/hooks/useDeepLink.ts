import { useEffect } from 'react'
import { idFromHash, initialDeepLink, openFromLink, setHash } from '../lib/deeplink'
import { useUiStore } from '../store/useUiStore'

/** Keeps the URL hash and the open exhibit in sync, in both views. */
export function useDeepLink() {
  const view = useUiStore((s) => s.view)
  const openId = useUiStore((s) => s.openId)

  // arriving by link in 2D: scroll to the card (3D handles it in MuseumScene)
  useEffect(() => {
    if (initialDeepLink && useUiStore.getState().view === '2d') openFromLink(initialDeepLink)
  }, [])

  // the user edits the hash by hand / follows another link while on the page
  useEffect(() => {
    const onHash = () => {
      const id = idFromHash()
      if (id) openFromLink(id)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  // 3D: the hash follows the open exhibit (2D updates it in goToExhibit)
  useEffect(() => {
    if (view === '3d') setHash(openId)
  }, [view, openId])
}
