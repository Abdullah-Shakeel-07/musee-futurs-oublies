import { MISSIONS, MISSIONS_FOR_EXIT } from '../data/missions'
import { useMuseumStore } from '../store/useMuseumStore'

const averageOf = (memory: Record<string, number>) => {
  const values = Object.values(memory)
  return values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0
}

/** Average memory of all future exhibits, 0–100. */
export function useAverageMemory(): number {
  return averageOf(useMuseumStore((s) => s.memory))
}

/** The exit portal opens at 90% memory OR when enough missions are done. */
export function isExitOpen(s = useMuseumStore.getState()): boolean {
  return averageOf(s.memory) >= 90 || Object.keys(s.missions).length >= MISSIONS_FOR_EXIT
}

export function useExitOpen(): boolean {
  const memory = useMuseumStore((s) => s.memory)
  const done = useMuseumStore((s) => Object.keys(s.missions).length)
  return averageOf(memory) >= 90 || done >= MISSIONS_FOR_EXIT
}

/** Missions with their state, plus the number completed. */
export function useMissions() {
  const done = useMuseumStore((s) => s.missions)
  const list = MISSIONS.map((mission) => ({ mission, done: !!done[mission.id] }))
  return { list, count: list.filter((m) => m.done).length, total: list.length }
}
