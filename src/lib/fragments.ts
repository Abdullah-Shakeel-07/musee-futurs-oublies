import { useEffect, useRef } from 'react'
import { STRINGS } from '../i18n'
import { stageForScene, useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'
import type { Activity } from '../types'
import { FRAGMENTS } from './narrative'
import { archiveOpenFor, useExitOpen } from './progress'

/** Records a fragment (the flash, announcement and Journal entry follow from the store). */
export const discoverFragment = (id: string) => useMuseumStore.getState().addFragment(id)

/** The Connections activity: reconnect this many future exhibits to their past roots */
export const CONNECTIONS_NEEDED = 3

/** Mounted once: automatic fragments, flash + announcement, stage and activity tracking. */
export function useFragmentWatcher() {
  const found = useMuseumStore((s) => s.fragmentsFound)
  const vaultUnlocked = useMuseumStore((s) => s.vaultUnlocked)
  const connections = useMuseumStore((s) => s.connections.length)
  const scene = useMuseumStore((s) => s.scene)
  const panel = useUiStore((s) => s.panel)
  const openId = useUiStore((s) => s.openId)
  const exitOpen = useExitOpen()

  // fragments that come from what the visitor already did
  useEffect(() => {
    if (vaultUnlocked) discoverFragment('frag-vault')
    if (connections >= CONNECTIONS_NEEDED) discoverFragment('frag-gallery')
  }, [vaultUnlocked, connections])

  // flash + announcement for every new fragment (not for the ones loaded from storage)
  const seen = useRef<string[]>([...found])
  useEffect(() => {
    seen.current = seen.current.filter((id) => found.includes(id)) // reset
    for (const id of found) {
      if (seen.current.includes(id)) continue
      seen.current.push(id)
      const frag = FRAGMENTS.find((f) => f.id === id)
      if (!frag) continue
      const lang = useMuseumStore.getState().language
      const ui = useUiStore.getState()
      ui.announce(STRINGS[lang].fragmentFound(frag.title[lang], frag.text[lang]), true)
      useUiStore.setState({ celebration: { id, n: (ui.celebration?.n ?? 0) + 1 } })
    }
  }, [found])

  // stage follows the scene; the hall becomes the "archive" stage once the final door is open
  useEffect(() => {
    const st = useMuseumStore.getState()
    st.setStage(scene === 'hall' && archiveOpenFor(found) ? 'archive' : stageForScene(scene))
  }, [scene, found])

  // what the visitor is doing right now (for the AI companion)
  useEffect(() => {
    const byPanel: Partial<Record<string, Activity>> = { vault: 'vault', wall: 'wall', salon: 'salon', terminal: 'terminal' }
    const act: Activity | null = (panel && byPanel[panel]) || (scene === 'hall' && openId ? 'gallery' : scene === 'archive' ? 'archive' : null)
    const cur = useMuseumStore.getState().currentPuzzleId
    // the vault puzzle reports which of its puzzles (vault-1…3) is on screen
    useMuseumStore.getState().setActivity(act, act === 'vault' && cur?.startsWith('vault-') ? cur : (act ?? undefined))
  }, [panel, openId, scene])

  const wasOpen = useRef(exitOpen)
  useEffect(() => {
    if (exitOpen && !wasOpen.current) {
      const lang = useMuseumStore.getState().language
      useUiStore.getState().announce(STRINGS[lang].exitOpenMsg)
      // ÉCHO says it too (a bubble above its device), unless it was silenced
      if (!useMuseumStore.getState().echoSilent)
        useUiStore.setState((u) => ({ echoBubble: { text: STRINGS[lang].exitOpenMsg, n: (u.echoBubble?.n ?? 0) + 1, ms: 9000 } }))
    }
    wasOpen.current = exitOpen
  }, [exitOpen])
}
