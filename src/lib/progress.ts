import { useActiveScene } from '../hooks/useActiveScene'
import { useT } from '../i18n'
import { useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'
import { FRAGMENTS } from './narrative'
import { HALL_FRAGMENTS, HALL_NEEDED, REQUIRED_FRAGMENT, archiveOpenFor, hallCount } from './storyRules'

const averageOf = (memory: Record<string, number>) => {
  const values = Object.values(memory)
  return values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0
}

/** Average memory of all future exhibits, 0–100. */
export function useAverageMemory(): number {
  return averageOf(useMuseumStore((s) => s.memory))
}

export { HALL_FRAGMENTS, HALL_NEEDED, REQUIRED_FRAGMENT, archiveOpenFor, hallCount }

/** The final door at the end of the hall (it leads to the Final Archive scene). */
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
  const revealed = useUiStore((s) => s.archiveRevealed)
  if (scene === 'lobby') return found.includes(REQUIRED_FRAGMENT) ? t.objEnterHall : t.objVault
  if (scene === 'hall') {
    if (archiveOpenFor(found)) return t.objArchive
    const missing = HALL_NEEDED - hallCount(found)
    return t.objMissing(missing, HALL_FRAGMENTS.filter((id) => !found.includes(id)).map((id) => t.objPlaces[id]))
  }
  if (scene === 'archive') return revealed ? t.objReveal : t.objFinal
  return ''
}
