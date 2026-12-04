import { useEffect, useRef } from 'react'
import { MISSIONS } from '../data/missions'
import { EXHIBITS } from '../data/exhibits'
import { STRINGS } from '../i18n'
import { useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'
import { echoSay } from './echo'
import { useExitOpen } from './progress'

const LORE_IDS = EXHIBITS.filter((e) => e.lore).map((e) => e.id)

/** Completes automatic keys and lets Écho react to each newly found key (mounted once). */
export function useMissionWatcher() {
  const visited = useMuseumStore((s) => s.visited)
  const missions = useMuseumStore((s) => s.missions)
  const exitOpen = useExitOpen()

  useEffect(() => {
    const visitedLore = LORE_IDS.filter((id) => visited[id]).length
    for (const m of MISSIONS) {
      if (m.auto && !missions[m.id] && m.auto({ visitedLore })) {
        useMuseumStore.getState().completeMission(m.id)
      }
    }
  }, [visited, missions])

  const seen = useRef<Record<string, boolean>>({ ...missions })
  useEffect(() => {
    for (const key of Object.keys(seen.current)) if (!missions[key]) delete seen.current[key] // reset
    for (const id of Object.keys(missions)) {
      if (seen.current[id]) continue
      seen.current[id] = true
      if (id === 'pattern' || id === 'incident' || id === 'message') {
        echoSay(`key:${id}`)
      } else if (id === 'salon') {
        echoSay('salon')
      }
    }
  }, [missions])

  const wasOpen = useRef(exitOpen)
  useEffect(() => {
    if (exitOpen && !wasOpen.current) {
      const lang = useMuseumStore.getState().language
      useUiStore.getState().announce(STRINGS[lang].exitOpenMsg)
      window.setTimeout(() => echoSay('allKeys'), 3500) // let the key's own line be heard first
    }
    wasOpen.current = exitOpen
  }, [exitOpen])
}
