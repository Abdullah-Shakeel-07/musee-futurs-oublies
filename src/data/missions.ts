/*
 * The three memory keys are the visit's required steps; they open the final archive.
 * Optional interactions (e.g. the Salon) can complete extra ids with
 * `useMuseumStore.getState().completeMission(id)` — they never block the story.
 */
import { KEYS, PATTERN_TARGET, type KeyId } from './story'
import type { Localized } from '../types'

export interface MissionContext {
  /** How many "lore" exhibits the visitor has looked at */
  visitedLore: number
}

export interface Mission {
  id: KeyId
  title: Localized
  /** Completed automatically as soon as this returns true */
  auto?: (ctx: MissionContext) => boolean
}

export const MISSIONS: Mission[] = KEYS.map((k) => ({
  id: k.id,
  title: k.label,
  auto: k.id === 'pattern' ? (c: MissionContext) => c.visitedLore >= PATTERN_TARGET : undefined,
}))

/** All the keys are needed to open the way to the final archive */
export const MISSIONS_FOR_EXIT = MISSIONS.length
