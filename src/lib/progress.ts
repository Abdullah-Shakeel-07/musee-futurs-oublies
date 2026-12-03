import { useMuseumStore } from '../store/useMuseumStore'

/** Average memory of all future exhibits, 0–100. */
export function useAverageMemory(): number {
  const memory = useMuseumStore((s) => s.memory)
  const values = Object.values(memory)
  return values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0
}
