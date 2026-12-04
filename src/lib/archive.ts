/*
 * Helpers of the Final Archive (scene 5): colours of the fragments, the revelation text with
 * the player's name, and which fragment contradicts a wrong answer.
 */
import type { Lang, Localized } from '../types'
import { REVELATION, type ArchiveAnswer } from './narrative'

/** One colour per fragment source (used by the floating 3D cards and the 2D cards). */
export const FRAGMENT_COLORS: Record<string, string> = {
  'frag-vault': '#c4b5fd',
  'frag-gallery': '#7dd3fc',
  'frag-wall': '#f9a8d4',
  'frag-salon': '#fcd34d',
  'frag-terminal': '#86efac',
}
export const fragmentColor = (id: string) => FRAGMENT_COLORS[id] ?? '#c4b5fd'

/** Inserts the player's name (or « Voyageur » / « Traveller ») into a text with {playerName}. */
export const withName = (text: Localized, lang: Lang, playerName: string): string =>
  text[lang].replace('{playerName}', playerName.trim() || REVELATION.nameFallback[lang])

/** The fragment ÉCHO points to for a wrong answer: the first contradicting one that was found. */
export const contradicting = (answer: ArchiveAnswer, found: string[]): string | undefined =>
  answer.contradictedBy.find((id) => found.includes(id)) ?? found[0]
