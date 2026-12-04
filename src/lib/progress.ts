import { MISSIONS, MISSIONS_FOR_EXIT } from '../data/missions'
import { KEY_IDS } from '../data/story'
import { useMuseumStore } from '../store/useMuseumStore'

const keysFound = (missions: Record<string, boolean>) => KEY_IDS.filter((id) => missions[id]).length

/** The way to the final archive opens once the three memory keys are found. */
export function isExitOpen(s = useMuseumStore.getState()): boolean {
  return keysFound(s.missions) >= MISSIONS_FOR_EXIT
}

export function useExitOpen(): boolean {
  return useMuseumStore((s) => keysFound(s.missions) >= MISSIONS_FOR_EXIT)
}

/** The memory keys with their state, plus the number found. */
export function useMissions() {
  const done = useMuseumStore((s) => s.missions)
  const list = MISSIONS.map((mission) => ({ mission, done: !!done[mission.id] }))
  return { list, count: list.filter((m) => m.done).length, total: list.length }
}
