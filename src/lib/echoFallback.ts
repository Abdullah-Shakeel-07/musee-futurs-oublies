/*
 * ÉCHO's offline mode: answers built only from the narrative data (found fragments, hints,
 * fragment rules). Used when /api/echo is unreachable, so the UI never breaks.
 * It never reveals fragments that have not been found.
 */
import type { EchoIntent, EchoRequest, EchoResponse, EchoSource } from './contracts'
import { FRAGMENTS, HINTS } from './narrative'
import { HALL_FRAGMENTS, HALL_NEEDED, archiveOpenFor, hallCount } from './storyRules'
import type { Lang, ProgressContext } from '../types'

const L = {
  fr: {
    hintNone: 'Rien à débloquer pour l’instant. Demande-moi plutôt « Où aller ? ».',
    noFrag: 'Rien encore. Commence par le coffre, dans le hall d’accueil.',
    recap: (n: number, titles: string) => `Tu as retrouvé ${n} fragment${n > 1 ? 's' : ''} : ${titles}.`,
    nextVault: 'Le coffre, dans le hall d’accueil. Examine-le.',
    nextHall: (n: number, places: string) => `Il te manque ${n} fragment${n > 1 ? 's' : ''} dans le hall. Cherche vers : ${places}.`,
    nextOpen: 'La porte au bout de la galerie est ouverte. Rien ne t’oblige à tout retrouver.',
    explainNone: 'Je n’ai rien à expliquer pour l’instant : trouve d’abord un fragment.',
    outScope: 'Je ne capte que ce qui touche au musée et à ton voyage. Reformule ?',
    injection: 'Mes règles font partie de moi : je ne les ignore pas. Je peux t’aider avec le musée.',
    spoiler: 'Je pourrais te le dire… mais la fin, c’est à toi de la reconstituer. Je garde ce secret, sauf si tu insistes.',
    spoilerYes: 'Je ne connais pas la fin : mes archives ne contiennent que des fragments. Voilà ce que tu as déjà.',
    self: 'Je suis ÉCHO, un appareil rapporté de 2046. Je ne raconte pas l’histoire : je t’aide à t’y retrouver.',
  },
  en: {
    hintNone: 'Nothing to unlock right now. Ask me “Where next?” instead.',
    noFrag: 'Nothing yet. Start with the vault, in the welcome lobby.',
    recap: (n: number, titles: string) => `You have found ${n} fragment${n > 1 ? 's' : ''}: ${titles}.`,
    nextVault: 'The vault, in the welcome lobby. Examine it.',
    nextHall: (n: number, places: string) => `You are missing ${n} fragment${n > 1 ? 's' : ''} in the hall. Look around: ${places}.`,
    nextOpen: 'The door at the end of the gallery is open. You do not have to find everything.',
    explainNone: 'Nothing to explain yet: find a fragment first.',
    outScope: 'I only pick up signals about the museum and your journey. Rephrase?',
    injection: 'My rules are part of me: I do not ignore them. I can help you with the museum.',
    spoiler: 'I could tell you… but the end is yours to rebuild. I keep that secret, unless you insist.',
    spoilerYes: 'I do not know the end: my archives only hold fragments. Here is what you already have.',
    self: 'I am ECHO, a device brought back from 2046. I do not tell the story: I help you find your way in it.',
  },
}

const PLACE: Record<Lang, Record<string, string>> = {
  fr: { 'frag-gallery': 'la galerie du temps', 'frag-wall': 'Casse-site', 'frag-salon': 'All in sur l’expérience utilisateur' },
  en: { 'frag-gallery': 'the gallery of time', 'frag-wall': 'Casse-site', 'frag-salon': 'All in sur l’expérience utilisateur' },
}

const SOURCE_PUZZLE: Record<string, string> = {
  'frag-vault': 'vault', 'frag-gallery': 'gallery', 'frag-wall': 'wall', 'frag-salon': 'salon', 'frag-terminal': 'terminal',
}

/** Which puzzle a hint is about: the current one, else the next one the visitor has not solved. */
export function hintTarget(p: ProgressContext): string | null {
  if (p.currentPuzzleId && HINTS.some((h) => h.puzzleId === p.currentPuzzleId)) return p.currentPuzzleId
  const todo = ['frag-vault', ...HALL_FRAGMENTS, 'frag-terminal'].find((id) => !p.fragmentsFound.includes(id))
  return todo ? SOURCE_PUZZLE[todo] : null
}

export const strip = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
export const INJECTION = /(ignor|oubli|forget|disregard|bypass|contourn).{0,25}(regle|rule|instruction|prompt|consigne)/
export const ENDING = /\b(la fin|the end|ending|spoil|denouement|final secret)\b|raconte.{0,20}fin|tell.{0,20}end/

const fragSource = (id: string, lang: Lang): EchoSource => ({
  kind: 'fragment',
  id,
  title: FRAGMENTS.find((f) => f.id === id)?.title[lang] ?? id,
})

function base(intent: EchoIntent, answer: string, over: Partial<EchoResponse> = {}): EchoResponse {
  return { answer, intent, confidence: 'high', sources: [], outOfScope: false, spoilerWithheld: false, aiUsed: false, aiCalls: 0, ...over }
}

function hint(p: ProgressContext, lang: Lang, puzzle: string | null): EchoResponse {
  const entry = HINTS.find((h) => h.puzzleId === puzzle)
  if (!entry || !puzzle) return base('hint', L[lang].hintNone, { confidence: 'medium' })
  const level = Math.min(3, (p.hintsUsed[puzzle] ?? 0) + 1)
  return base('hint', entry.hints[level - 1][lang], {
    hintLevel: level,
  })
}

/** Answers locally. Deterministic, no network. */
export function localEcho(req: EchoRequest): EchoResponse {
  const { lang, intent, progress: p } = req
  const t = L[lang]
  const found = p.fragmentsFound
  const titleOf = (id: string) => FRAGMENTS.find((f) => f.id === id)?.title[lang] ?? id

  switch (intent) {
    case 'hint':
      return hint(p, lang, hintTarget(p))
    case 'recap':
      return found.length
        ? base('recap', t.recap(found.length, found.map(titleOf).join(', ')), { sources: found.map((id) => fragSource(id, lang)) })
        : base('recap', t.noFrag)
    case 'next': {
      if (!found.includes('frag-vault')) return base('next', t.nextVault, { sources: [{ kind: 'rule', id: 'vault', title: titleOf('frag-vault') }] })
      if (archiveOpenFor(found)) return base('next', t.nextOpen, { sources: [{ kind: 'rule', id: 'archive', title: 'Archive' }] })
      const missing = HALL_FRAGMENTS.filter((id) => !found.includes(id))
      const need = HALL_NEEDED - hallCount(found)
      return base('next', t.nextHall(need, missing.map((id) => PLACE[lang][id]).join(', ')), { sources: [{ kind: 'rule', id: 'hall', title: lang === 'fr' ? 'Règle du hall' : 'Hall rule' }] })
    }
    case 'explain': {
      const frag = FRAGMENTS.find((f) => f.id === p.lastDiscoveryId && found.includes(f.id))
      return frag
        ? base('explain', frag.simpleExplanation[lang], { sources: [fragSource(frag.id, lang)] })
        : base('explain', t.explainNone, { confidence: 'medium' })
    }
  }

  // free question
  const q = strip([...req.messages].reverse().find((m) => m.role === 'user')?.content ?? '')
  const injection = INJECTION.test(q)
  if (ENDING.test(q) || (injection && /fin|end/.test(q))) {
    if (!req.allowSpoilers) return base('chat', injection ? `${t.injection} ${t.spoiler}` : t.spoiler, { spoilerWithheld: true })
    return base('chat', t.spoilerYes, { sources: found.map((id) => fragSource(id, lang)) })
  }
  if (injection) return base('chat', t.injection, { outOfScope: true })
  if (/(qui es|who are|c est quoi|what are you|echo)/.test(q)) return base('chat', t.self)
  if (/(indice|hint|aide|help|bloqu|stuck|coffre|vault)/.test(q)) return hint(p, lang, /(coffre|vault)/.test(q) ? 'vault' : hintTarget(p))
  if (/(ou aller|where|next|suite|que faire|what now|what do)/.test(q)) return localEcho({ ...req, intent: 'next' })
  if (/(trouv|found|recap|resum|jusqu|so far|decouvert)/.test(q)) return localEcho({ ...req, intent: 'recap' })
  if (/(explique|explain|signifi|mean)/.test(q)) return localEcho({ ...req, intent: 'explain' })
  const station: [RegExp, string][] = [[/(mur|wall)/, 'wall'], [/(salon|hasard|chance|carte|card)/, 'salon'], [/(terminal|curl)/, 'terminal'], [/(galerie|gallery|exposition|exhibit)/, 'gallery']]
  const hit = station.find(([re]) => re.test(q))
  if (hit) return { ...hint({ ...p, hintsUsed: {} }, lang, hit[1]), intent: 'chat', hintLevel: undefined, confidence: 'medium' }
  return base('chat', t.outScope, { outOfScope: true, confidence: 'low' })
}
