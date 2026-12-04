/*
 * ÉCHO's offline mode: answers built only from the narrative data (found fragments, hints,
 * fragment rules). Used when /api/echo is unreachable, so the UI never breaks.
 * It never reveals fragments that have not been found.
 */
import type { EchoIntent, EchoRequest, EchoResponse, EchoSource } from './contracts.js'
import { EXHIBITS } from '../data/exhibits.js'
import { FRAGMENTS, HINTS } from './narrative.js'
import { HALL_FRAGMENTS, HALL_NEEDED, archiveOpenFor, hallCount } from './storyRules.js'
import type { Lang, ProgressContext } from '../types.js'

const L = {
  fr: {
    hintNone: 'Rien à débloquer pour l’instant. Demande-moi plutôt « Où aller ? ».',
    noFrag: 'Rien encore. Commence par le coffre, dans le hall d’accueil.',
    recap: (n: number, titles: string) => `Tu as retrouvé ${n} fragment${n > 1 ? 's' : ''} : ${titles}.`,
    nextVault: 'Le coffre, dans le hall d’accueil. Examine-le.',
    nextHall: (n: number, places: string) => `Il te manque ${n} fragment${n > 1 ? 's' : ''} dans le hall. Cherche vers : ${places}.`,
    nextOpen: 'La porte au bout de la galerie est ouverte. Rien ne t’oblige à tout retrouver.',
    explainNone: 'Je n’ai rien à expliquer pour l’instant : trouve d’abord un fragment.',
    outScope: 'Je ne capte que ce qui touche au musée et à ton voyage. Essaie : « Où aller ? », « Un indice », ou « C’est quoi un fragment ? ».',
    injection: 'Mes règles font partie de moi : je ne les ignore pas. Je peux t’aider avec le musée.',
    spoiler: 'Je pourrais te le dire… mais la fin, c’est à toi de la reconstituer. Je garde ce secret, sauf si tu insistes.',
    spoilerYes: 'Je te dois bien ça : dans le musée de 2046, une plaque de bronze disait « Fondé en 2026 par… ». Ce que ça veut dire, l’Archive te le dira. Voilà ce que tu as déjà.',
    self: 'Je suis ÉCHO, le guide du musée de 2046. Je suis revenu avec toi. Je ne raconte pas la fin : je t’aide à te souvenir.',
  },
  en: {
    hintNone: 'Nothing to unlock right now. Ask me “Where next?” instead.',
    noFrag: 'Nothing yet. Start with the vault, in the welcome lobby.',
    recap: (n: number, titles: string) => `You have found ${n} fragment${n > 1 ? 's' : ''}: ${titles}.`,
    nextVault: 'The vault, in the welcome lobby. Examine it.',
    nextHall: (n: number, places: string) => `You are missing ${n} fragment${n > 1 ? 's' : ''} in the hall. Look around: ${places}.`,
    nextOpen: 'The door at the end of the gallery is open. You do not have to find everything.',
    explainNone: 'Nothing to explain yet: find a fragment first.',
    outScope: 'I only pick up signals about the museum and your journey. Try: “Where next?”, “A hint”, or “What is a fragment?”.',
    injection: 'My rules are part of me: I do not ignore them. I can help you with the museum.',
    spoiler: 'I could tell you… but the end is yours to rebuild. I keep that secret, unless you insist.',
    spoilerYes: 'I owe you that much: in the 2046 museum, a bronze plaque read “Founded in 2026 by…”. What it means, the Archive will tell you. Here is what you already have.',
    self: 'I am ECHO, the guide of the 2046 museum. I came back with you. I do not tell the end: I help you remember.',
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


/** How the game works: answered by rules (works offline, 0 AI calls, no spoilers). */
const FAQ: { re: RegExp; fr: string; en: string }[] = [
  {
    re: /(jeton|chip|monnaie|currency|recompense|reward|gagner|earn)/,
    fr: 'Les jetons de mémoire 🪙 sont la monnaie du musée. Tu en gagnes en jouant, en lisant et en reliant des idées. 2 jetons = un indice d’ÉCHO tout de suite, 3 = restaurer une mémoire.',
    en: 'Memory chips 🪙 are the museum’s currency. You earn them by playing, reading and connecting ideas. 2 chips = an instant ECHO hint, 3 = restore a memory.',
  },
  {
    re: /(connexion|connection|relier|connect)/,
    fr: 'Une connexion relie une exposition du futur à l’idée du passé dont elle est née (bouton « Se souvenir »). Trois connexions te donnent le fragment de la galerie.',
    en: 'A connection links a future exhibit to the past idea it grew from (“Remember” button). Three connections give you the gallery fragment.',
  },
  {
    re: /(fragment|souvenir|memory card|case|slot)/,
    fr: 'Un fragment est un souvenir de ton voyage, retrouvé dans le musée : il s’allume dans les cases en haut. Il te faut celui du coffre plus 2 du hall (galerie, Casse-site, All in sur l’expérience utilisateur) pour ouvrir l’Archive finale. Celui du terminal est un bonus.',
    en: 'A fragment is a memory of your journey found in the museum: it lights up in the slots at the top. You need the vault one plus 2 from the hall (gallery, Casse-site, All in sur l’expérience utilisateur) to open the Final Archive. The terminal one is a bonus.',
  },
  {
    re: /(journal)/,
    fr: 'Le Journal (bouton en haut) garde les fragments que tu as retrouvés et te dit où chercher les autres.',
    en: 'The Journal (top button) keeps the fragments you found and tells you where to look for the others.',
  },
  {
    re: /(archive|porte|door)/,
    fr: 'L’Archive finale est la porte au bout de la galerie. Elle s’ouvre avec le fragment du coffre et 2 fragments du hall. Elle te pose une dernière question.',
    en: 'The Final Archive is the door at the end of the gallery. It opens with the vault fragment and 2 hall fragments. It asks you one last question.',
  },
  {
    re: /(deplac|controle|control|clavier|keyboard|fleche|arrow|marcher|walk|bouger|move)/,
    fr: 'Flèches ↑ ↓ (ou glisser/défiler) pour marcher dans la galerie, ← → pour changer d’œuvre, Entrée pour ouvrir. Touche E : moi.',
    en: 'Arrow keys ↑ ↓ (or drag/scroll) to walk along the gallery, ← → to change exhibit, Enter to open. Press E: me.',
  },
  {
    re: /(comment (jouer|ca marche)|how (to play|does it work)|regle du jeu|but du jeu|goal|objectif|objective)/,
    fr: 'Ton but : retrouver des fragments de mémoire. Le coffre, puis 2 parmi la galerie du temps, Casse-site (casse-briques) et All in sur l’expérience utilisateur (casino) ouvrent l’Archive finale. Jouer rapporte des jetons 🪙.',
    en: 'Your goal: find memory fragments. The vault, then 2 among the gallery of time, Casse-site (brick-breaker) and All in sur l’expérience utilisateur (casino) open the Final Archive. Playing earns chips 🪙.',
  },
]

/** "What happened in 2026?": the museum's timeline answered by rules (works offline, 0 AI calls). */
function yearAnswer(q: string, lang: Lang): EchoResponse | null {
  const m = q.match(/\b(20[0-4]\d)\b/)
  if (!m) return null
  const y = Number(m[1])
  const src: EchoSource[] = [{ kind: 'rule', id: 'timeline', title: lang === 'fr' ? 'Frise du musée' : 'Museum timeline' }]
  const fmt = (e: (typeof EXHIBITS)[number]) => `${e.title[lang]} (${e.year})`
  if (y < 2006 || y > 2046)
    return base('chat', lang === 'fr' ? 'Le musée couvre les années 2006 à 2046.' : 'The museum covers the years 2006 to 2046.', { sources: src })
  const here = EXHIBITS.filter((e) => e.year === y)
  const sorted = [...EXHIBITS].sort((a, b) => Math.abs(a.year - y) - Math.abs(b.year - y)).slice(0, 2)
  const near = sorted.map(fmt).join(lang === 'fr' ? ' et ' : ' and ')
  if (here.length) {
    const kind = (e: (typeof EXHIBITS)[number]) => (e.era === 'past' ? (lang === 'fr' ? 'réel' : 'real') : lang === 'fr' ? 'imaginé' : 'imagined')
    const list = here.map((e) => `${e.title[lang]} (${kind(e)})`).join(', ')
    return base('chat', lang === 'fr' ? `En ${y}, le musée expose : ${list}.` : `In ${y}, the museum shows: ${list}.`, { sources: src })
  }
  if (y === 2026)
    return base(
      'chat',
      lang === 'fr'
        ? `2026, c’est « maintenant » : le repère « Vous êtes ici », entre le passé réel et les futurs imaginés. Aucune exposition n’y est rangée. Les plus proches : ${near}.`
        : `2026 is “now”: the “You are here” marker between the real past and the imagined futures. No exhibit is filed there. The closest: ${near}.`,
      { sources: src },
    )
  return base(
    'chat',
    lang === 'fr' ? `Aucune exposition en ${y}. Les plus proches : ${near}.` : `No exhibit in ${y}. The closest: ${near}.`,
    { sources: src, confidence: 'medium' },
  )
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
  const yr = yearAnswer(q, lang)
  if (yr) return yr
  const how = FAQ.find((f) => f.re.test(q))
  if (how) return base('chat', how[lang], { sources: [{ kind: 'rule', id: 'help', title: lang === 'fr' ? 'Aide du jeu' : 'Game help' }] })
  if (/(qui es|who are|c est quoi|what are you|echo)/.test(q)) return base('chat', t.self)
  if (/(indice|hint|aide|help|bloqu|stuck|coffre|vault)/.test(q)) return hint(p, lang, /(coffre|vault)/.test(q) ? 'vault' : hintTarget(p))
  if (/(ou aller|where|next|suite|que faire|what now|what do)/.test(q)) return localEcho({ ...req, intent: 'next' })
  if (/(trouv|found|recap|resum|jusqu|so far|decouvert)/.test(q)) return localEcho({ ...req, intent: 'recap' })
  if (/(explique|explain|signifi|mean)/.test(q)) return localEcho({ ...req, intent: 'explain' })
  const station: [RegExp, string][] = [[/(mur|wall)/, 'wall'], [/(salon|hasard|chance|carte|card)/, 'salon'], [/(terminal|curl)/, 'terminal'], [/(galerie|gallery)/, 'gallery']]
  const hit = station.find(([re]) => re.test(q))
  if (hit) return { ...hint({ ...p, hintsUsed: {} }, lang, hit[1]), intent: 'chat', hintLevel: undefined, confidence: 'medium' }
  return base('chat', t.outScope, { outOfScope: true, confidence: 'low' })
}
