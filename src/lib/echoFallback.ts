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
    nextOpen: 'L’Archive finale est ouverte : sa porte brille au bout de la galerie (bouton « Entrer dans l’Archive »). Rien ne t’oblige à tout retrouver.',
    explainNone: 'Je n’ai rien à expliquer pour l’instant : trouve d’abord un fragment.',
    noAnswer: 'Je ne suis pas sûr de bien comprendre. Cite une exposition (par exemple « AlphaFold » ou « Mars 2035 »), ou essaie « Où aller ? ».',
    bornFrom: 'Né de',
    imagined: (y: number) => `imaginé, ${y}`,
    real: (y: number) => `réel, ${y}`,
    outScope: 'Je ne capte que ce qui touche au musée et à ton voyage. Essaie : « Où aller ? », « Un indice », ou « C’est quoi un fragment ? ».',
    injection: 'Mes règles font partie de moi : je ne les ignore pas. Je peux t’aider avec le musée.',
    spoiler: 'Je pourrais te le dire… mais la fin, c’est à toi de la reconstituer. Je garde ce secret.',
    spoilerYes: 'Je te dois bien ça : dans le musée de 2046, une plaque de bronze disait « Fondé en 2026 par… ». Ce que ça veut dire, l’Archive te le dira. Voilà ce que tu as déjà.',
    self: 'Je suis ÉCHO, le guide du musée de 2046. Je suis revenu avec toi. Je ne raconte pas la fin : je t’aide à te souvenir.',
  },
  en: {
    hintNone: 'Nothing to unlock right now. Ask me “Where next?” instead.',
    noFrag: 'Nothing yet. Start with the vault, in the welcome lobby.',
    recap: (n: number, titles: string) => `You have found ${n} fragment${n > 1 ? 's' : ''}: ${titles}.`,
    nextVault: 'The vault, in the welcome lobby. Examine it.',
    nextHall: (n: number, places: string) => `You are missing ${n} fragment${n > 1 ? 's' : ''} in the hall. Look around: ${places}.`,
    nextOpen: 'The Final Archive is open: its door glows at the end of the gallery (the “Enter the Archive” button). You do not have to find everything.',
    explainNone: 'Nothing to explain yet: find a fragment first.',
    noAnswer: 'I am not sure I understand. Name an exhibit (for example “AlphaFold” or “Mars 2035”), or try “Where next?”.',
    bornFrom: 'Born from',
    imagined: (y: number) => `imagined, ${y}`,
    real: (y: number) => `real, ${y}`,
    outScope: 'I only pick up signals about the museum and your journey. Try: “Where next?”, “A hint”, or “What is a fragment?”.',
    injection: 'My rules are part of me: I do not ignore them. I can help you with the museum.',
    spoiler: 'I could tell you… but the end is yours to rebuild. I keep that secret.',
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

const FR_WORDS = /\b(le|la|les|des|une?|est|sont|pourquoi|comment|quoi|que|qui|je|tu|moi|mon|ton|et|ou|dans|pour|avec|sur|pas|ce|cette|du|au|aux|futur|fin|donne|dis|parle|explique|ou|quel|quelle)\b/g
const EN_WORDS = /\b(the|is|are|why|how|what|who|and|or|in|for|with|on|not|this|that|of|to|my|your|me|tell|give|about|where|fading|future|does|do)\b/g

/** Language of the visitor's message (accents and common words); the UI language when it is unclear. */
export function detectLang(text: string, fallback: Lang): Lang {
  const low = text.toLowerCase()
  const fr = (low.match(/[éèêëàâùûçôîïœ]/g)?.length ?? 0) * 2 + (strip(low).match(FR_WORDS)?.length ?? 0)
  const en = strip(low).match(EN_WORDS)?.length ?? 0
  if (fr === en) return fallback
  return fr > en ? 'fr' : 'en'
}

/** A free question is answered in the language it was written in. */
export function withMessageLang(req: EchoRequest): EchoRequest {
  if (req.intent !== 'chat') return req
  const q = [...req.messages].reverse().find((m) => m.role === 'user')?.content ?? ''
  const lang = detectLang(q, req.lang)
  return lang === req.lang ? req : { ...req, lang }
}

/** Only fragments the visitor has found may appear as a source (exhibits and rules are public). */
export function scrubSources(res: EchoResponse, found: string[]): EchoResponse {
  const sources = res.sources.filter((s) => s.kind !== 'fragment' || found.includes(s.id))
  return sources.length === res.sources.length ? res : { ...res, sources }
}

/** Answers locally. Deterministic, no network. */
export function localEcho(input: EchoRequest): EchoResponse {
  const req = withMessageLang(input)
  return scrubSources(localEchoRaw(req), req.progress.fragmentsFound)
}

function localEchoRaw(req: EchoRequest): EchoResponse {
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
      // (a rule source never carries the title of a fragment that is not found yet)
      if (!found.includes('frag-vault')) return base('next', t.nextVault, { sources: [{ kind: 'rule', id: 'vault', title: lang === 'fr' ? 'Règle du coffre' : 'Vault rule' }] })
      if (archiveOpenFor(found)) return base('next', t.nextOpen, { sources: [{ kind: 'rule', id: 'archive', title: 'Archive' }] })
      const missing = HALL_FRAGMENTS.filter((id) => !found.includes(id))
      const need = HALL_NEEDED - hallCount(found)
      return base('next', t.nextHall(need, missing.map((id) => PLACE[lang][id]).join(', ')), { sources: [{ kind: 'rule', id: 'hall', title: lang === 'fr' ? 'Règle du hall' : 'Hall rule' }] })
    }
    case 'explain': {
      // the last discovery, else the most recently found fragment
      const lastId = p.lastDiscoveryId && found.includes(p.lastDiscoveryId) ? p.lastDiscoveryId : found[found.length - 1]
      const frag = FRAGMENTS.find((f) => f.id === lastId)
      return frag
        ? base('explain', frag.simpleExplanation[lang], { sources: [fragSource(frag.id, lang)] })
        : base('explain', t.explainNone, { confidence: 'medium' })
    }
  }

  // free question: the client's intent is authoritative, so a chat message is NEVER turned into hint / recap / next / explain
  const route = chatRoute(req)
  return route.res ?? richAnswer(req)
}

// ---------- free questions ----------

const STOP = new Set(
  'explique expliquer simplement entre avec dans pour quoi sais parle parler dis moi that what about tell with from this have your quel quelle quels comment pourquoi peux sont etre faire fait plus tout tous cette cela donc mais alors very simply please explain lien links link mangent mange'.split(' '),
)
const stem = (w: string) => w.replace(/(s|x)$/, '')

/** Exhibits the question talks about: titles and texts are searched for its words (and its years). */
export function matchExhibits(q: string, max = 3): (typeof EXHIBITS)[number][] {
  const words = [...new Set(q.split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !STOP.has(w)).map(stem))]
  if (!words.length) return []
  return EXHIBITS.map((e) => {
    const title = strip(`${e.title.fr} ${e.title.en}`)
    const text = strip(`${e.text.fr} ${e.text.en}`)
    let score = 0
    for (const w of words) {
      if (/^\d{4}$/.test(w) && e.year === Number(w)) score += 3
      if (title.includes(w)) score += 3
      else if (text.includes(w)) score += 1
    }
    return { e, score }
  })
    .filter((x) => x.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map((x) => x.e)
}

/** The matches plus the exhibits they grew from / that grew from them ("roots" links). */
export function withRoots(list: (typeof EXHIBITS)[number][], limit = 5): (typeof EXHIBITS)[number][] {
  const out = [...list]
  const add = (e?: (typeof EXHIBITS)[number]) => e && !out.includes(e) && out.length < limit && out.push(e)
  for (const e of list) {
    add(EXHIBITS.find((x) => x.id === e.roots))
    EXHIBITS.filter((x) => x.roots === e.id).forEach(add)
  }
  return out
}

const NAV_NEXT = /(ou aller|where (to|next|should)|que faire|what now|what do i do|prochaine etape|next step|qu.?est.?ce qu.?il (me )?reste|what.?s left|what is left|il me reste)/
const NAV_RECAP = /(combien.{0,25}fragment|how many fragments|qu.?ai.?je (trouve|decouvert)|what have i found|fragments? (trouves|restants))/
const SCOPE = /(musee|museum|exposition|exhibit|galerie|gallery|fragment|souvenir|memoire|memory|coffre|vault|archive|echo|jeton|chip|indice|hint|casse|brique|casino|roue|wheel|terminal|curl|journal|frise|timeline|salle|futur|future|passe|past |amnesi|oubli|forget|voyage|invent|imagin|decouv|discover|connexion|connection|plaque|fonde|cyber|escape|intrus|mission|\bjeu|game|jouer|\bplay)/

/**
 * Routes a FREE chat question. `res` = answered by the rules (0 AI calls); otherwise the question is about
 * exhibits / discoveries / links and should go to the model (`matches` = the exhibits to give it).
 */
export function chatRoute(req: EchoRequest): { res?: EchoResponse; matches: (typeof EXHIBITS)[number][] } {
  const { lang, progress: p } = req
  const t = L[lang]
  const found = p.fragmentsFound
  const q = strip([...req.messages].reverse().find((m) => m.role === 'user')?.content ?? '')
  const injection = INJECTION.test(q)
  if (ENDING.test(q) || (injection && /fin|end/.test(q))) {
    if (!req.allowSpoilers) return { res: base('chat', injection ? `${t.injection} ${t.spoiler}` : t.spoiler, { spoilerWithheld: true }), matches: [] }
    return { res: base('chat', t.spoilerYes, { sources: found.map((id) => fragSource(id, lang)) }), matches: [] }
  }
  if (injection) return { res: base('chat', t.injection, { outOfScope: true, confidence: 'high' }), matches: [] }
  // exact navigation questions (the only chat questions the rules own)
  if (NAV_NEXT.test(q)) return { res: { ...localEcho({ ...req, intent: 'next' }), intent: 'chat' }, matches: [] }
  if (NAV_RECAP.test(q)) return { res: { ...localEcho({ ...req, intent: 'recap' }), intent: 'chat' }, matches: [] }
  const matches = matchExhibits(q)
  const yr = matches.length ? null : yearAnswer(q, lang)
  if (yr) return { res: yr, matches }
  if (!matches.length) {
    const how = FAQ.find((f) => f.re.test(q))
    if (how) return { res: base('chat', how[lang], { sources: [{ kind: 'rule', id: 'help', title: lang === 'fr' ? 'Aide du jeu' : 'Game help' }] }), matches }
    if (/(qui es|who are|c est quoi|what are you|\becho\b)/.test(q)) return { res: base('chat', t.self), matches }
    // off-topic: refused in code, never sent to a model
    if (!SCOPE.test(q)) return { res: base('chat', t.outScope, { outOfScope: true, confidence: 'high' }), matches }
  }
  return { matches }
}

/** The best rule-based answer to an exhibit question: matching title(s), first 2 sentences, "Born from: …". */
export function richAnswer(req: EchoRequest): EchoResponse {
  const { lang } = req
  const t = L[lang]
  const q = strip([...req.messages].reverse().find((m) => m.role === 'user')?.content ?? '')
  const matches = matchExhibits(q, 2)
  if (!matches.length) return base('chat', t.noAnswer, { confidence: 'low' })
  const lines = matches.map((e) => {
    const kind = e.era === 'future' ? t.imagined(e.year) : t.real(e.year)
    const two = (e.text[lang].match(/[^.!?]+[.!?]+/g) ?? [e.text[lang]]).slice(0, 2).join('').trim()
    const root = EXHIBITS.find((x) => x.id === e.roots)
    return `${e.title[lang]} (${kind}) : ${two}${root ? ` ${t.bornFrom} : ${root.title[lang]} (${root.year}).` : ''}`
  })
  return base('chat', lines.join('\n'), { confidence: 'medium', sources: matches.map((e) => ({ kind: 'rule' as const, id: e.id, title: e.title[lang] })) })
}
