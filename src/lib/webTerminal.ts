/*
 * The in-browser terminal: understands a small, honest subset of `curl` and sends it to the same
 * endpoint (/api/curl) that real curl reaches, so the text is identical to what a real terminal sees.
 */
const FALLBACK_HOST = 'musee-futurs-oublies.vercel.app'
/** The address a visitor would give to a real curl: this site's own host (the public one when running locally). */
export function siteHost(): string {
  if (typeof location === 'undefined') return FALLBACK_HOST
  const h = location.host
  return /^(localhost|127\.|\[::1\])/.test(h) ? FALLBACK_HOST : h
}
export const SITE_HOST = siteHost()

export interface CurlRequest {
  method: 'GET' | 'POST'
  /** /api/curl URL to fetch (path + query already mapped) */
  url: string
  body?: string
}
export type Parsed =
  | { kind: 'curl'; request: CurlRequest }
  | { kind: 'clear' }
  | { kind: 'help' }
  | { kind: 'empty' }
  | { kind: 'error'; message: string }

/** Splits a command line like a shell does (single/double quotes, backslash escapes). */
export function tokenize(line: string): string[] | null {
  const out: string[] = []
  let cur = ''
  let quote: '"' | "'" | null = null
  let has = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (quote) {
      if (ch === quote) quote = null
      else if (ch === '\\' && quote === '"' && i + 1 < line.length) cur += line[++i]
      else cur += ch
    } else if (ch === '"' || ch === "'") {
      quote = ch
      has = true
    } else if (ch === '\\' && i + 1 < line.length) {
      cur += line[++i]
      has = true
    } else if (/\s/.test(ch)) {
      if (cur || has) out.push(cur)
      cur = ''
      has = false
    } else cur += ch
  }
  if (quote) return null
  if (cur || has) out.push(cur)
  return out
}

const NO_ARG = new Set(['-s', '-S', '-L', '-k', '-v', '-i', '-sL', '-Ls', '-sS', '-sSL', '-fsSL', '-fsL', '-sk', '--silent', '--show-error', '--location', '--insecure', '--verbose', '--compressed', '--fail', '--globoff', '-g'])
const WITH_ARG = new Set(['--max-time', '-m', '-H', '--header', '-A', '--user-agent', '--connect-timeout', '-o', '--output'])
const DATA = new Set(['-d', '--data', '--data-raw', '--data-urlencode', '--data-binary'])

/** Turns the URL a visitor typed into the /api/curl request. `profile` is the signed-in profile (or null). */
export function buildRequest(
  rawUrl: string,
  method: 'GET' | 'POST',
  body: string | undefined,
  lang: 'fr' | 'en',
  profile: string | null,
): CurlRequest | { error: string } {
  let target = rawUrl
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(target)) target = target.startsWith('/') ? `http://${SITE_HOST}${target}` : `http://${target}`
  let u: URL
  try {
    u = new URL(target)
  } catch {
    return { error: `curl: (3) URL rejected: ${rawUrl}` }
  }
  const here = typeof location !== 'undefined' ? location.hostname : ''
  const host = u.hostname.toLowerCase()
  if (host !== SITE_HOST && host !== FALLBACK_HOST && host !== here && host !== 'localhost' && host !== '127.0.0.1')
    return { error: `curl: (6) Could not resolve host: ${u.hostname}   (this terminal only reaches ${SITE_HOST})` }

  let path = u.pathname.replace(/\/+$/, '') || '/'
  // /en|/fr then /u/<profile>, as the server understands them; add the signed-in profile when none was given.
  let lp = ''
  const l = path.match(/^\/(en|fr)(?=\/|$)/)
  if (l) {
    lp = l[0]
    path = path.slice(3) || '/'
  }
  const q = new URLSearchParams(u.search)
  q.set('path', `${lp}${path}` || '/')
  if (!l && !q.has('lang')) q.set('lang', lang)
  // the signed-in profile travels as ?profile= (not as /u/<profile>), so the screens look exactly like the jury's
  if (profile && !/^\/u\/[a-z]+(\/|$)/.test(path) && !q.has('profile')) q.set('profile', profile)
  return { method, url: `/api/curl?${q.toString()}`, body }
}

export function parseCommand(line: string, lang: 'fr' | 'en', profile: string | null): Parsed {
  const t = tokenize(line.trim())
  if (!t) return { kind: 'error', message: 'unterminated quote' }
  if (t.length === 0) return { kind: 'empty' }
  const [cmd, ...args] = t
  if (cmd === 'clear' || cmd === 'cls') return { kind: 'clear' }
  if (cmd === 'help' || cmd === '?' || cmd === 'man') return { kind: 'help' }
  if (cmd !== 'curl') return { kind: 'error', message: `${cmd}: command not found. Type "help".` }

  let method: 'GET' | 'POST' = 'GET'
  let body: string | undefined
  let url: string | undefined
  for (let i = 0; i < args.length; i++) {
    const a = args[i]
    if (a === '-X' || a === '--request') {
      const m = (args[++i] ?? '').toUpperCase()
      if (m !== 'GET' && m !== 'POST') return { kind: 'error', message: `curl: only GET and POST are supported here (got ${m || 'nothing'})` }
      method = m
    } else if (DATA.has(a)) {
      const d = args[++i]
      if (d === undefined) return { kind: 'error', message: `curl: option ${a}: requires parameter` }
      body = body === undefined ? d : `${body}&${d}`
      method = 'POST' // like real curl: -d implies POST
    } else if (NO_ARG.has(a)) continue
    else if (WITH_ARG.has(a)) i++
    else if (a.startsWith('-') && a.length > 1) return { kind: 'error', message: `curl: option ${a}: not supported in this terminal` }
    else url = a
  }
  if (!url) return { kind: 'error', message: 'curl: try \'curl --help\' ... or just: curl -sL ' + SITE_HOST }
  const r = buildRequest(url, method, body, lang, profile)
  return 'error' in r ? { kind: 'error', message: r.error } : { kind: 'curl', request: r }
}

/** Title and subtitle of the Archive Terminal dialog. */
export const TERMINAL_HEADING = {
  fr: { title: 'Le Terminal des Archives', sub: 'Défi curl-moi ça · le musée en version terminal' },
  en: { title: 'The Archive Terminal', sub: 'curl-moi ça challenge · the museum as a terminal' },
}

/* ---- ANSI colours → styled runs --------------------------------------------------------- */
export interface Run {
  text: string
  color?: string
  bold?: boolean
  dim?: boolean
}
const COLORS: Record<number, string> = {
  30: '#6b7280', 31: '#f87171', 32: '#4ade80', 33: '#facc15', 34: '#60a5fa', 35: '#e879f9', 36: '#22d3ee', 37: '#e5e7eb',
  90: '#9ca3af', 91: '#fca5a5', 92: '#86efac', 93: '#fde047', 94: '#93c5fd', 95: '#f0abfc', 96: '#67e8f9', 97: '#ffffff',
}

/** One line of text with SGR codes (ESC[…m) → runs. Other escape sequences are dropped. */
export function ansiRuns(line: string): Run[] {
  const runs: Run[] = []
  let st: Omit<Run, 'text'> = {}
  // eslint-disable-next-line no-control-regex
  const re = /\x1b\[([0-9;]*)([A-Za-z])/g
  let last = 0
  const push = (text: string) => text && runs.push({ text, ...st })
  for (let m = re.exec(line); m; m = re.exec(line)) {
    push(line.slice(last, m.index))
    last = m.index + m[0].length
    if (m[2] !== 'm') continue
    for (const code of (m[1] || '0').split(';').map(Number)) {
      if (code === 0) st = {}
      else if (code === 1) st = { ...st, bold: true }
      else if (code === 2) st = { ...st, dim: true }
      else if (code === 22) st = { ...st, bold: false, dim: false }
      else if (code === 39) st = { ...st, color: undefined }
      else if (COLORS[code]) st = { ...st, color: COLORS[code] }
    }
  }
  push(line.slice(last))
  return runs
}
