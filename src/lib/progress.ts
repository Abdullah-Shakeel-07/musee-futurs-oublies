import { useActiveScene } from '../hooks/useActiveScene'
import { useT } from '../i18n'
import { useMuseumStore } from '../store/useMuseumStore'
import { FRAGMENTS } from './narrative'

const averageOf = (memory: Record<string, number>) => {
  const values = Object.values(memory)
  return values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0
}

/** Average memory of all future exhibits, 0–100. */
export function useAverageMemory(): number {
  return averageOf(useMuseumStore((s) => s.memory))
}

/** The vault fragment plus any 2 of the 3 hall fragments open the Final Archive (never everything). */
export const REQUIRED_FRAGMENT = 'frag-vault'
export const HALL_FRAGMENTS = ['frag-gallery', 'frag-wall', 'frag-salon']
export const HALL_NEEDED = 2

export const hallCount = (found: string[]) => HALL_FRAGMENTS.filter((id) => found.includes(id)).length
export const archiveOpenFor = (found: string[]) =>
  found.includes(REQUIRED_FRAGMENT) && hallCount(found) >= HALL_NEEDED

/** The final door at the end of the hall (placeholder for the Final Archive scene). */
export function isExitOpen(s = useMuseumStore.getState()): boolean {
  return archiveOpenFor(s.fragmentsFound)
}

export function useExitOpen(): boolean {
  return archiveOpenFor(useMuseumStore((s) => s.fragmentsFound))
}

/** All fragments with their state, plus the counts (the optional one is not part of the total). */
export function useFragments() {
  const found = useMuseumStore((s) => s.fragmentsFound)
  const list = FRAGMENTS.map((fragment) => ({ fragment, found: found.includes(fragment.id) }))
  return { list, count: found.length, total: FRAGMENTS.length, found }
}

/** One sentence: what to do right now. '' when there is nothing to say (entrance, stairs…). */
export function useObjective(): string {
  const t = useT()
  const scene = useActiveScene()
  const found = useMuseumStore((s) => s.fragmentsFound)
  if (scene === 'lobby') return found.includes(REQUIRED_FRAGMENT) ? t.objEnterHall : t.objVault
  if (scene === 'hall') return archiveOpenFor(found) ? t.objArchive : t.objHall(Math.min(HALL_NEEDED, hallCount(found)), HALL_NEEDED)
  return ''
}
