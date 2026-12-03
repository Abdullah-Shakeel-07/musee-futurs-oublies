import { useEffect, useRef } from 'react'
import { MISSIONS } from '../data/missions'
import { STRINGS } from '../i18n'
import { useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'
import { useExitOpen } from './progress'

/** Completes automatic missions and celebrates every newly completed one (mounted once). */
export function useMissionWatcher() {
  const memory = useMuseumStore((s) => s.memory)
  const vaultUnlocked = useMuseumStore((s) => s.vaultUnlocked)
  const missions = useMuseumStore((s) => s.missions)
  const exitOpen = useExitOpen()

  useEffect(() => {
    for (const m of MISSIONS) {
      if (m.auto && !missions[m.id] && m.auto({ vaultUnlocked, memory })) {
        useMuseumStore.getState().completeMission(m.id)
      }
    }
  }, [memory, vaultUnlocked, missions])

  const seen = useRef<Record<string, boolean>>({ ...missions })
  useEffect(() => {
    for (const key of Object.keys(seen.current)) if (!missions[key]) delete seen.current[key] // reset
    for (const id of Object.keys(missions)) {
      if (seen.current[id]) continue
      seen.current[id] = true
      const mission = MISSIONS.find((m) => m.id === id)
      if (!mission) continue
      const lang = useMuseumStore.getState().language
      const ui = useUiStore.getState()
      ui.announce(STRINGS[lang].missionAccomplished(mission.title[lang]), true)
      useUiStore.setState({ celebration: { id, n: (ui.celebration?.n ?? 0) + 1 } })
    }
  }, [missions])

  const wasOpen = useRef(exitOpen)
  useEffect(() => {
    if (exitOpen && !wasOpen.current) {
      const lang = useMuseumStore.getState().language
      useUiStore.getState().announce(STRINGS[lang].exitOpenMsg)
    }
    wasOpen.current = exitOpen
  }, [exitOpen])
}
