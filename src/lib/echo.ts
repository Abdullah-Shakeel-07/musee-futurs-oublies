/*
 * Écho, the companion. It speaks one short line at a time, and it can be asked three things.
 * Everything here is scripted (works offline, never spoils). The AI copilot (Copilote Responsable)
 * plugs into `askEcho` later: same inputs (progress), same output shape (a few short lines).
 */
import { ASK, ECHO, ECHO_FOG, KEY_IDS, KEY_RECAP, KEY_WHERE, type EchoMoment } from '../data/story'
import { useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'
import type { Localized } from '../types'

/** Makes Écho say the lines of a story moment. */
export function echoSay(moment: EchoMoment) {
  sayLines(ECHO[moment])
}

export function sayLines(lines: Localized[]) {
  useUiStore.setState((s) => ({ echo: { lines, n: (s.echo?.n ?? 0) + 1 } }))
}

export type AskKind = keyof typeof ASK

/** Scripted answers to the three quick questions. */
export async function askEcho(kind: AskKind): Promise<Localized[]> {
  const { missions } = useMuseumStore.getState()
  const found = KEY_IDS.filter((id) => missions[id])
  const missing = KEY_IDS.filter((id) => !missions[id])
  if (kind === 'recap') {
    return found.length ? found.slice(-2).map((id) => KEY_RECAP[id]) : [ECHO_FOG]
  }
  if (!missing.length) {
    return [{ fr: 'Il ne reste que la dernière porte, au fond de la galerie.', en: 'Only the last door remains, at the far end of the gallery.' }]
  }
  const where = KEY_WHERE[missing[0]]
  return kind === 'next' ? [where] : [{ fr: 'Un indice : ' + where.fr, en: 'A hint: ' + where.en }]
}
