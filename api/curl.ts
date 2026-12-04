/*
 * Terminal version of the museum: same data as the website
 * (src/data/exhibits.ts), rendered as 80-column text/plain.
 * vercel.json sends curl/wget/HTTPie (and non-HTML clients) here.
 */
import { EXHIBITS } from '../src/data/exhibits.js'
import type { Exhibit, Lang, Room } from '../src/types.js'
import { JOURNAL } from './_lib/text/journal.js'
import {
  BANNER,
  WIDTH,
  WRAP,
  bar,
  box,
  center,
  divider,
  fadeLine,
  paint,
  rule,
  wrap,
  type Style,
} from './_lib/text/render.js'
import { DEFAULT_PROFILE, PROFILES, isGuest, isProfileId } from './_lib/profiles.js'
import {
  durable,
  loadState,
  logEvent,
  memoryOf,
  restoreMemory,
  saveState,
  type MuseumState,
} from './_lib/text/store.js'

const SITE = 'https://musee-futurs-oublies.vercel.app'
const ROOMS: Room[] = ['health', 'space', 'planet', 'digital', 'society']
const ACTIONS: Record<string, number> = { read: 10, listen: 25 }

const T = {
  fr: {
    purpose: [
      'Un musée de 2006 à 2046 : le passé est réel, le futur est imaginé.',
      'Revenu de 2046 amnésique, vous restaurez les souvenirs du futur qui s’effacent.',
      'Chaque souvenir restauré ici apparaît aussi sur le site.',
    ],
    commands: 'COMMANDES',
    cmds: [
      ['/', 'cet écran'],
      ['/timeline', 'toute la frise 2006-2046'],
      ['/exhibit/f2035-mars', 'une œuvre en détail (les id sont dans /timeline)'],
      ['/rooms/space', 'salles : health space planet digital society'],
      ['/memory', 'état de la mémoire du musée'],
      ['/help', 'aide et exemples'],
      ['-d action=listen /exhibit/f2035-mars/restore', 'restaurer un souvenir (POST)'],
    ],
    afterRestore: 'puis relancez /memory pour voir le changement',
    options: `English : curl -sL ${SITE}/en (ou ?lang=en). Sans couleurs : ?color=0. Texte abîmé : ?fade=1.`,
    cryptic: 'Le terminal se souvient de ce que le navigateur oublie…',
    past: 'ARCHIVES RÉELLES 2006–2026',
    future: 'SOUVENIRS DU FUTUR 2026–2046 (imaginés)',
    here: '2026 — VOUS ÊTES ICI',
    room: 'Salle',
    memory: 'Mémoire',
    real: 'réel',
    imagined: 'imaginé : ce souvenir peut disparaître',
    source: 'Source',
    bornFrom: 'Né de',
    restoreHint: 'Restaurer :',
    footer: `Visitez le site dans un navigateur pour l’expérience 3D complète : ${SITE}`,
    notFound: 'Écran introuvable. Essayez /help.',
    noExhibit: 'Œuvre introuvable',
    noRoom: 'Salle inconnue',
    rooms: { health: 'Santé', space: 'Espace', planet: 'Planète', digital: 'Numérique', society: 'Humanité' },
    restored: 'Souvenir restauré',
    onlyFuture: 'Cette œuvre est réelle : elle ne s’efface pas, rien à restaurer.',
    badAction: 'Action inconnue. Choisissez : read ou listen.',
    needPost: 'Cette action demande POST :',
    memTitle: 'MÉMOIRE DU MUSÉE',
    avg: 'Mémoire moyenne du futur',
    restores: 'Restaurations depuis un terminal',
    storage: durable ? 'stockage partagé (durable)' : 'stockage temporaire (instance)',
    sync: 'Le site lit les mêmes valeurs sur /api/state.',
    journalTitle: 'JOURNAL DE BORD — 2046 (bonus du terminal)',
    helpTitle: 'AIDE',
    helpLines: [
      'Chaque écran est du texte brut en 80 colonnes, UTF-8.',
      'Couleurs ANSI par défaut ; ajoutez ?color=0 pour les retirer.',
      'Langue : /fr (défaut) ou /en devant le chemin (/en/timeline), ou ?lang=en.',
      'Windows : utilisez curl.exe.',
      'Profils (optionnel) : /u/final (défaut) · /u/test · /u/guest (rien n’est enregistré).',
    ],
    example: 'Exemples',
  },
  en: {
    purpose: [
      'A museum from 2006 to 2046: the past is real, the future is imagined.',
      'Back from 2046 with amnesia, you restore the memories of the future that fade.',
      'Every memory restored here also appears on the website.',
    ],
    commands: 'COMMANDS',
    cmds: [
      ['/', 'this screen'],
      ['/timeline', 'the whole 2006-2046 timeline'],
      ['/exhibit/f2035-mars', 'one exhibit in detail (ids are listed in /timeline)'],
      ['/rooms/space', 'rooms: health space planet digital society'],
      ['/memory', 'state of the museum memory'],
      ['/help', 'help and examples'],
      ['-d action=listen /exhibit/f2035-mars/restore', 'restore a memory (POST)'],
    ],
    afterRestore: 'then run /memory again to see the change',
    options: `Français : curl -sL ${SITE}/fr (or ?lang=fr). No colours: ?color=0. Damaged text: ?fade=1.`,
    cryptic: 'The terminal remembers what the browser forgets…',
    past: 'REAL ARCHIVES 2006–2026',
    future: 'MEMORIES OF THE FUTURE 2026–2046 (imagined)',
    here: '2026 — YOU ARE HERE',
    room: 'Room',
    memory: 'Memory',
    real: 'real',
    imagined: 'imagined: this memory can vanish',
    source: 'Source',
    bornFrom: 'Born from',
    restoreHint: 'Restore:',
    footer: `Visit the site in a browser for the full 3D experience: ${SITE}`,
    notFound: 'Screen not found. Try /help.',
    noExhibit: 'Exhibit not found',
    noRoom: 'Unknown room',
    rooms: { health: 'Health', space: 'Space', planet: 'Planet', digital: 'Digital', society: 'Humanity' },
    restored: 'Memory restored',
    onlyFuture: 'This exhibit is real: it does not fade, nothing to restore.',
    badAction: 'Unknown action. Choose: read or listen.',
    needPost: 'This action needs POST:',
    memTitle: 'MUSEUM MEMORY',
    avg: 'Average memory of the future',
    restores: 'Restorations from a terminal',
    storage: durable ? 'shared storage (durable)' : 'temporary storage (instance)',
    sync: 'The website reads the same values from /api/state.',
    journalTitle: 'LOGBOOK — 2046 (terminal bonus)',
    helpTitle: 'HELP',
    helpLines: [
      'Every screen is plain text, 80 columns, UTF-8.',
      'ANSI colours are on by default; add ?color=0 to remove them.',
      'Language: /fr (default) or /en before the path (/en/timeline), or ?lang=en.',
      'Windows: use curl.exe.',
      'Profiles (optional): /u/final (default) · /u/test · /u/guest (nothing is saved).',
    ],
    example: 'Examples',
  },
} as const

type Dict = (typeof T)[Lang]
interface Ctx {
  lang: Lang
  t: Dict
  s: Style
  state: MuseumState
  fade: boolean
  /** Profile whose data is shown, and the site URL (with /u/<profile> when chosen explicitly) */
  profile: string
  site: string
}

/**
 * A light, deterministic "fading" effect (like the web UI): at most one letter
 * is blanked per word, only in words of 6+ letters, never the first two or the
 * last letter. The effect stays readable and weakens as memory is restored.
 */
function fade(text: string, memory: number, seed: string, on = true): string {
  if (!on) return text
  const chance = Math.max(0, (100 - memory) / 100) * 0.55
  let h = 0
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  const rnd = () => {
    h = (h + 0x6d2b79f5) >>> 0
    let r = Math.imul(h ^ (h >>> 15), 1 | h)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
  return text.replace(/\p{L}{6,}/gu, (word) => {
    if (rnd() >= chance) return word
    const letters = Array.from(word)
    const i = 2 + Math.floor(rnd() * (letters.length - 3))
    letters[i] = '·'
    return letters.join('')
  })
}

/** Exhibit text: always fully readable, unless the visitor asks for the damaged look (?fade=1). */
const body = (c: Ctx, e: Exhibit, memory: number): string =>
  e.era === 'future' && c.fade ? fade(e.text[c.lang], memory, e.id) : e.text[c.lang]

/** Fading without losing a letter: low memory dims the text (colour only). */
function shade(c: Ctx, lines: string[], memory: number): string[] {
  if (memory >= 60) return lines
  return lines.map((l) => paint(c.s, memory >= 30 ? 'dim' : 'grey', l))
}

const memOf = (c: Ctx, e: Exhibit): number => (e.era === 'past' ? 100 : memoryOf(c.state, e.id))
const sorted = (list: Exhibit[]) => [...list].sort((a, b) => a.year - b.year || a.id.localeCompare(b.id))

/** A curl command that never exceeds 80 columns: the URL goes on its own line if needed. */
function curl(url: string, flags = ''): string[] {
  const one = `curl -sL ${flags ? flags + ' ' : ''}${url}`
  return one.length <= WIDTH ? [one] : [`curl -sL ${flags} \\`, `  ${url}`]
}

const BANNER_W = Math.max(...BANNER.map((l) => l.length))

function header(c: Ctx, title?: string): string[] {
  const out = ['', fadeLine(c.s), ...BANNER.map((l) => paint(c.s, 'cyan', center(l.padEnd(BANNER_W))))]
  out.push(paint(c.s, 'magenta', center('F U T U R S   O U B L I É S')), fadeLine(c.s))
  if (isGuest(c.profile))
    out.push(paint(c.s, 'grey', center(c.lang === 'en' ? 'guest: nothing is saved' : 'invité : rien n’est enregistré')))
  if (title) out.push('', paint(c.s, 'bold', divider(title)))
  return out
}

const footer = (c: Ctx): string[] => [
  '',
  rule('─'),
  ...wrap(c.t.footer).map((l) => paint(c.s, 'dim', l)),
]

function exhibitBlock(c: Ctx, e: Exhibit): string[] {
  const m = memOf(c, e)
  const future = e.era === 'future'
  const tone = future ? 'magenta' : 'cyan'
  const out = [
    paint(c.s, tone, `${e.year}  `) + paint(c.s, 'bold', e.title[c.lang]),
    paint(c.s, 'grey', `      ${c.t.room}: ${c.t.rooms[e.room]}  ·  id: ${e.id}`),
  ]
  out.push(...shade(c, wrap(body(c, e, m), WRAP, '      '), future ? m : 100))
  out.push(`      ${c.t.memory} ${bar(m, 20)} ${Math.round(m)}%${future ? '' : '  (' + c.t.real + ')'}`)
  return out
}

function listing(c: Ctx, list: Exhibit[]): string[] {
  const items = sorted(list)
  const out: string[] = []
  const past = items.filter((e) => e.era === 'past')
  const future = items.filter((e) => e.era === 'future')
  out.push('', paint(c.s, 'cyan', divider(c.t.past, '─')), '')
  for (const e of past) out.push(...exhibitBlock(c, e), '')
  out.push(...box([paint(c.s, 'yellow', center(c.t.here, WIDTH - 4))]), '')
  out.push(paint(c.s, 'magenta', divider(c.t.future, '─')), '')
  for (const e of future) out.push(...exhibitBlock(c, e), '')
  return out
}

function home(c: Ctx): string[] {
  const out = header(c)
  out.push('')
  for (const p of c.t.purpose) out.push(p) // exactly three lines, never wrapped (each fits in 80 columns)
  out.push('')
  out.push(paint(c.s, 'bold', divider(c.t.commands, '─')), '')
  for (const [cmd, what] of c.t.cmds) {
    const lines = cmd.startsWith('-d')
      ? curl(`${c.site}/${cmd.split(' /')[1]}`, `-X POST ${cmd.split(' /')[0]}`)
      : curl(`${c.site}${cmd === '/' ? '' : cmd}`)
    for (const l of lines) out.push(paint(c.s, 'green', l))
    out.push(`    ${what}`)
    if (cmd.startsWith('-d')) out.push(paint(c.s, 'yellow', `    ${c.t.afterRestore}`))
  }
  out.push('', ...wrap(c.t.options).map((l) => paint(c.s, 'grey', l)), '')
  out.push(paint(c.s, 'dim', center(c.t.cryptic)))
  out.push(...footer(c))
  return out
}

function help(c: Ctx): string[] {
  const out = header(c, c.t.helpTitle)
  out.push('', ...c.t.helpLines.flatMap((l) => wrap('• ' + l, WRAP, '')))
  out.push('', paint(c.s, 'bold', c.t.example), '')
  for (const x of [
    ...curl(`${c.site}/timeline`),
    ...curl(`"${c.site}/rooms/space?lang=en"`),
    ...curl(`${c.site}/exhibit/f2046-moon`),
    ...curl(`${c.site}/exhibit/f2046-moon/restore`, '-X POST -d action=listen'),
  ])
    out.push(paint(c.s, 'green', x))
  out.push(...footer(c))
  return out
}

function exhibitPage(c: Ctx, e: Exhibit): string[] {
  const m = memOf(c, e)
  const out = header(c, `${e.year} — ${c.t.rooms[e.room]}`)
  out.push('', paint(c.s, 'bold', `${e.title[c.lang]}`), '')
  out.push(...shade(c, wrap(body(c, e, m)), e.era === 'future' ? m : 100), '')
  out.push(`${c.t.memory} ${bar(m, 30)} ${Math.round(m)}%`)
  out.push(e.era === 'past' ? c.t.real : paint(c.s, 'magenta', c.t.imagined), '')
  if (e.source) out.push(`${c.t.source}: ${e.source}`)
  if (e.roots) {
    const r = EXHIBITS.find((x) => x.id === e.roots)
    if (r) out.push(`${c.t.bornFrom}: ${r.title[c.lang]} (${r.year}) → /exhibit/${r.id}`)
  }
  const children = EXHIBITS.filter((x) => x.roots === e.id)
  for (const ch of children) out.push(`→ ${ch.year} ${ch.title[c.lang]}  /exhibit/${ch.id}`)
  if (e.era === 'future') {
    out.push('', c.t.restoreHint)
    for (const l of curl(`${c.site}/exhibit/${e.id}/restore`, '-X POST -d action=listen'))
      out.push(paint(c.s, 'green', l))
    out.push(paint(c.s, 'grey', '  action = read (+10) | listen (+25)'))
  }
  out.push(...footer(c))
  return out
}

function roomPage(c: Ctx, room: Room): string[] {
  const out = header(c, `${c.t.room}: ${c.t.rooms[room]}`)
  out.push(...listing(c, EXHIBITS.filter((e) => e.room === room)))
  out.push(...footer(c))
  return out
}

function memoryPage(c: Ctx): string[] {
  const fut = EXHIBITS.filter((e) => e.era === 'future')
  const avg = fut.reduce((a, e) => a + memoryOf(c.state, e.id), 0) / fut.length
  const out = header(c, c.t.memTitle)
  out.push('', `${c.t.avg}: ${bar(avg, 30)} ${Math.round(avg)}%`)
  out.push(`${c.t.restores}: ${c.state.restores}`, '')
  for (const e of sorted(fut)) {
    const m = memoryOf(c.state, e.id)
    const tone = m >= 60 ? 'green' : m >= 30 ? 'yellow' : 'red'
    const title = e.title[c.lang]
    out.push(`${e.year} ${(title.length > 38 ? title.slice(0, 37) + '…' : title).padEnd(38)} ${paint(c.s, tone, bar(m, 20))} ${String(Math.round(m)).padStart(3)}%`)
  }
  out.push('', paint(c.s, 'grey', `${c.t.storage}. ${c.t.sync}`))
  out.push(...footer(c))
  return out
}

/** « text » : the spaces inside French quotes are non-breaking, so the wrapper never splits a quote mark off. */
const nbspQuotes = (t: string): string => t.replace(/«\s+/g, '«\u00a0').replace(/\s+»/g, '\u00a0»')

function journalPage(c: Ctx): string[] {
  const out = header(c, c.t.journalTitle)
  out.push('')
  for (const j of JOURNAL) {
    out.push(paint(c.s, 'yellow', `[${j.date}]`))
    out.push(...wrap(nbspQuotes(j[c.lang]), WRAP, '  '), '')
  }
  out.push(...footer(c))
  return out
}

function restoredPage(c: Ctx, e: Exhibit, action: string, before: number, after: number): string[] {
  const out = header(c, c.t.restored)
  out.push('', paint(c.s, 'bold', `${e.year}  ${e.title[c.lang]}`), '')
  out.push(`${c.t.memory}  ${bar(before, 20)} ${before}%`)
  out.push(`      ${paint(c.s, 'green', '↓ +' + ACTIONS[action] + ' (' + action + ')')}`)
  out.push(`${c.t.memory}  ${paint(c.s, 'green', bar(after, 20))} ${after}%`, '')
  out.push(...shade(c, wrap(body(c, e, after), WRAP, '  '), after))
  out.push('', paint(c.s, 'grey', c.t.sync))
  out.push(...footer(c))
  return out
}

/** Error screen: wrapped message, a way out (/help) and the footer. All within 80 columns. */
const fail = (c: Ctx, status: number, lines: string[]): Response =>
  text(
    [
      '',
      ...lines.flatMap((l) => (/^(curl| )/.test(l) ? [l] : wrap(l))),
      '',
      paint(c.s, 'green', c.lang === 'en' ? 'Help: /help   ·   Home: /' : 'Aide : /help   ·   Accueil : /'),
      ...footer(c),
    ],
    status,
  )

function text(lines: string[], status = 200): Response {
  return new Response(lines.join('\n') + '\n', {
    status,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

async function handle(request: Request): Promise<Response> {
  const url = new URL(request.url)
  let path = (url.searchParams.get('path') ?? url.pathname).replace(/\/+$/, '') || '/'
  // Prefixes, in any order: /en | /fr (language) and /u/<profile> (whose data to use).
  let langPrefix: string | undefined
  let profilePrefix: string | undefined
  for (let i = 0; i < 2; i++) {
    const l = path.match(/^\/(en|fr)(?=\/|$)/)
    if (l && !langPrefix) {
      langPrefix = l[1]
      path = path.slice(3) || '/'
      continue
    }
    const u = path.match(/^\/u\/([a-z]+)(?=\/|$)/)
    if (u && !profilePrefix) {
      profilePrefix = u[1]
      path = path.slice(u[0].length) || '/'
    }
  }
  const asked = langPrefix ?? url.searchParams.get('lang')
  const acceptsEn = /^\s*en\b/i.test(request.headers.get('accept-language') ?? '')
  const lang: Lang = asked === 'en' || (!asked && acceptsEn) ? 'en' : 'fr'
  const color = url.searchParams.get('color') !== '0' && !process.env.NO_COLOR
  const wanted = profilePrefix ?? url.searchParams.get('profile')
  if (wanted && !isProfileId(wanted)) {
    const c0 = { lang, t: T[lang], s: { color } } as Ctx
    return fail(c0, 404, [`${lang === 'en' ? 'Unknown profile' : 'Profil inconnu'}: ${wanted}`, PROFILES.map((p) => `/u/${p.id}`).join('  ')])
  }
  const profile = wanted ?? DEFAULT_PROFILE
  const state = await loadState(profile)
  const c: Ctx = {
    lang,
    t: T[lang],
    s: { color },
    state,
    fade: url.searchParams.get('fade') === '1',
    profile,
    site: profilePrefix ? `${SITE}/u/${profile}` : SITE,
  }
  const parts = path.split('/').filter(Boolean)

  // POST /exhibit/<id>/restore  (action=read|listen|quiz)
  if (parts[0] === 'exhibit' && parts[2] === 'restore') {
    const e = EXHIBITS.find((x) => x.id === parts[1])
    if (!e) return fail(c, 404, [`${c.t.noExhibit}: ${parts[1]}`])
    if (request.method !== 'POST')
      return fail(c, 405, [c.t.needPost, ...curl(`${c.site}/exhibit/${e.id}/restore`, '-X POST -d action=listen')])
    if (e.era !== 'future') return fail(c, 400, [c.t.onlyFuture])
    const form = new URLSearchParams(await request.text())
    const action = (form.get('action') ?? 'listen').toLowerCase()
    if (!(action in ACTIONS)) return fail(c, 400, [c.t.badAction])
    const { before, after } = restoreMemory(state, e.id, ACTIONS[action])
    await saveState(profile, state)
    await logEvent(profile, { type: 'restore', source: 'curl', exhibitId: e.id, action, from: Math.round(before), to: Math.round(after) })
    return text(restoredPage(c, e, action, Math.round(before), Math.round(after)))
  }

  if (request.method !== 'GET' && request.method !== 'HEAD')
    return fail(c, 405, ['Method not allowed.'])

  if (path === '/') return text(home(c))
  if (path === '/help') return text(help(c))
  if (path === '/journal') {
    if (!state.journalRead) {
      state.journalRead = true // the website picks this up and gives the optional "frag-terminal" fragment
      await saveState(profile, state)
      await logEvent(profile, { type: 'journal', source: 'curl' })
    }
    return text(journalPage(c))
  }
  if (path === '/memory') return text(memoryPage(c))
  if (path === '/timeline') {
    return text([...header(c, '2006 → 2046'), ...listing(c, EXHIBITS), ...footer(c).slice(1)])
  }
  if (parts[0] === 'exhibit' && parts.length === 2) {
    const e = EXHIBITS.find((x) => x.id === parts[1])
    return e ? text(exhibitPage(c, e)) : fail(c, 404, [`${c.t.noExhibit}: ${parts[1]}`, c.t.notFound])
  }
  if (parts[0] === 'rooms' && parts.length === 1) {
    return text([...header(c, c.t.room), '', ...ROOMS.map((r) => `/rooms/${r}`.padEnd(20) + c.t.rooms[r]), ...footer(c)])
  }
  if (parts[0] === 'rooms' && parts.length === 2) {
    const room = ROOMS.find((r) => r === parts[1])
    return room ? text(roomPage(c, room)) : fail(c, 404, [`${c.t.noRoom}: ${parts[1]}`, ROOMS.join(' ')])
  }
  return fail(c, 404, [c.t.notFound])
}

export const GET = handle
export const HEAD = handle
export const POST = handle
