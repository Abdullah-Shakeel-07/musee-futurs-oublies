/*
 * Cyber Escape, puzzle 2 (vault-2) — « Les traces de l'intrus » (digital forensics).
 * Two steps: (1) find the intruder's IP in the access log (filter / sort), (2) decode the Base64 token
 * hidden in its user-agent to learn its login ("admin"). The parent (VaultPuzzle) owns the timer and the
 * penalties; this component only reports hints, wrong answers and the solution.
 */
import { useMemo, useState } from 'react'

const ANSWER_IP = '203.0.113.46'
const USER = 'admin'
const TOKEN = btoa(`oubli:login=${USER}`) // generated in code, never typed

const OK_IPS = ['192.0.2.14', '192.0.2.31', '198.51.100.7', '198.51.100.23', '192.0.2.88', '198.51.100.61']
const OK_PATHS = ['/exhibits/2046', '/memories/1987', '/archive/index', '/visitors/count', '/memories/2031', '/exhibits/hall-3', '/health', '/memories/2009']
const OK_UA = [
  'Mozilla/5.0 (X11; Linux x86_64) Firefox/131.0',
  'Mozilla/5.0 (Windows NT 10.0) Chrome/128.0',
  'Mozilla/5.0 (Macintosh) Safari/17.4',
  'MuseumKiosk/3.2 (hall-2)',
]
const pad = (n: number) => String(n).padStart(2, '0')
const clock = (m: number, s: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}:${pad(s)}`

interface Row {
  id: number
  time: string
  ip: string
  method: string
  path: string
  status: number
  ua: string
}
type SortKey = 'time' | 'ip' | 'method'

function buildLogs(): Row[] {
  const rows: Omit<Row, 'id'>[] = []
  for (let i = 0; i < 20; i++) {
    rows.push({
      time: clock(2 * 60 + 41 + i * 4, (i * 17) % 60),
      ip: OK_IPS[i % OK_IPS.length],
      method: i === 11 ? 'POST' : 'GET',
      path: OK_PATHS[(i * 3) % OK_PATHS.length],
      status: i === 5 ? 404 : i === 13 ? 304 : i === 11 ? 201 : 200,
      ua: OK_UA[i % OK_UA.length],
    })
  }
  // decoy: a legitimate maintenance delete
  rows.push({ time: '03:48:09', ip: '192.0.2.88', method: 'DELETE', path: '/cache/tmp', status: 200, ua: OK_UA[3] })
  ;[1987, 1994, 1999, 2003, 2008, 2012, 2019, 2024, 2031, 2037].forEach((y, i) =>
    rows.push({ time: clock(3 * 60 + 14, 2 + i * 5), ip: ANSWER_IP, method: 'DELETE', path: `/memories/${y}`, status: 204, ua: `Oubli/1.0 (tok=${TOKEN})` }),
  )
  return rows.map((r, i) => ({ ...r, id: i + 1 }))
}
const tokenOf = (ua: string) => /tok=([A-Za-z0-9+/=]+)/.exec(ua)?.[1]

const TEXT = {
  fr: {
    title: 'Les traces de l’intrus',
    steps: ['Trouve l’adresse IP de l’intrus dans le journal.', 'Décode son message caché pour connaître son identifiant.'],
    logRegion: 'Journal d’accès du coffre',
    lines: (a: number, b: number) => `${a}/${b} lignes`,
    ip: 'IP',
    ipPh: 'ex. 203.0',
    method: 'Méthode',
    reset: 'Réinitialiser',
    cols: { time: 'Heure', ip: 'IP', method: 'Méthode', path: 'Chemin', code: 'Code', ua: 'User-agent' },
    decode: 'décoder',
    decodeAria: (n: number) => `Décoder le jeton de la ligne ${n}`,
    empty: 'Aucune ligne. Élargis les filtres.',
    decoder: 'Décodeur Base64',
    decoderPh: 'Colle une chaîne Base64, ou clique « décoder » dans le journal',
    result: 'Résultat ici',
    invalid: 'Base64 invalide',
    q1: 'Étape 1 · Quelle adresse IP efface les souvenirs ?',
    q2: 'Étape 2 · Quel identifiant l’intrus utilise-t-il ?',
    ipAnswerPh: '000.000.000.000',
    loginPh: 'identifiant',
    submit: 'Valider',
    hint: 'Indice',
    okIp: 'Bonne adresse. Que cache son user-agent ?',
    badIp: 'Ce n’est pas lui. Regarde qui envoie les requêtes DELETE.',
    okLogin: 'Identifiant confirmé. L’anneau 2 s’ouvre.',
    badLogin: 'Pas encore. Clique « décoder » sur une ligne de l’intrus et lis le mot après « login= ».',
    key: 'Clé pour l’anneau 3',
    keepIt: 'Garde cet identifiant : l’intrus a tenté de verrouiller le coffre sous ce nom…',
    next: 'Continuer',
    hints1: ['Filtre par méthode DELETE.', 'Une seule adresse revient presque partout. Trie par IP.', 'Les suppressions sont toutes autour de 03:14.'],
    hints2: [
      'Le user-agent de l’intrus contient « tok= » suivi d’un texte étrange.',
      'Clique sur « décoder » à côté de cette ligne.',
      'Le résultat ressemble à oubli:login=… Le mot après le signe = est l’identifiant.',
    ],
  },
  en: {
    title: 'The intruder’s traces',
    steps: ['Find the intruder’s IP address in the log.', 'Decode its hidden message to learn its login.'],
    logRegion: 'Vault access log',
    lines: (a: number, b: number) => `${a}/${b} lines`,
    ip: 'IP',
    ipPh: 'e.g. 203.0',
    method: 'Method',
    reset: 'Reset',
    cols: { time: 'Time', ip: 'IP', method: 'Method', path: 'Path', code: 'Code', ua: 'User-agent' },
    decode: 'decode',
    decodeAria: (n: number) => `Decode the token of line ${n}`,
    empty: 'No lines. Widen the filters.',
    decoder: 'Base64 decoder',
    decoderPh: 'Paste a Base64 string, or click “decode” in the log',
    result: 'Result here',
    invalid: 'Invalid Base64',
    q1: 'Step 1 · Which IP address is erasing the memories?',
    q2: 'Step 2 · Which login does the intruder use?',
    ipAnswerPh: '000.000.000.000',
    loginPh: 'login',
    submit: 'Submit',
    hint: 'Hint',
    okIp: 'Right address. What does its user-agent hide?',
    badIp: 'Not that one. Look at who sends the DELETE requests.',
    okLogin: 'Login confirmed. Ring 2 opens.',
    badLogin: 'Not yet. Click “decode” on one of the intruder’s lines and read the word after “login=”.',
    key: 'Key for ring 3',
    keepIt: 'Keep this login: the intruder tried to lock the vault under that name…',
    next: 'Continue',
    hints1: ['Filter by the DELETE method.', 'One address shows up almost everywhere. Sort by IP.', 'All the deletions happen around 03:14.'],
    hints2: [
      'The intruder’s user-agent contains “tok=” followed by strange text.',
      'Click “decode” next to that line.',
      'The result looks like oubli:login=… The word after the = sign is the login.',
    ],
  },
}

const field = 'rounded-md border border-white/25 bg-black/40 px-2 py-1.5 text-xs text-white placeholder:text-slate-500'
const btn = 'rounded-lg border border-white/30 bg-white/5 px-3 py-2 text-sm font-semibold text-white hover:bg-white/10 focus-visible:ring-4 focus-visible:ring-amber-200 focus-visible:outline-none disabled:opacity-50'

export interface VaultLogsProps {
  lang: 'fr' | 'en'
  /** timer over: nothing can be typed */
  locked: boolean
  /** a hint was shown (the parent charges the time penalty) */
  onHint: () => void
  /** a wrong answer (the parent charges the penalty and tells ÉCHO) */
  onWrong: () => void
  /** both steps solved and the visitor pressed "Continue" */
  onSolved: () => void
}

export function VaultLogs({ lang, locked, onHint, onWrong, onSolved }: VaultLogsProps) {
  const t = TEXT[lang]
  const logs = useMemo(() => buildLogs(), [])
  const [ipFilter, setIpFilter] = useState('')
  const [method, setMethod] = useState('ALL')
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: 'time', dir: 'asc' })
  const [b64, setB64] = useState('')
  const [ip, setIp] = useState('')
  const [login, setLogin] = useState('')
  const [ipOk, setIpOk] = useState(false)
  const [solved, setSolved] = useState(false)
  const [tries, setTries] = useState(0)
  const [hints, setHints] = useState(0)
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null)

  const decoded = useMemo(() => {
    if (!b64.trim()) return null
    try {
      return { ok: true, text: atob(b64.trim()) }
    } catch {
      return { ok: false, text: t.invalid }
    }
  }, [b64, t.invalid])

  const view = useMemo(() => {
    const f = logs.filter((r) => r.ip.includes(ipFilter.trim()) && (method === 'ALL' || r.method === method))
    const d = sort.dir === 'asc' ? 1 : -1
    return [...f].sort((a, b) => (a[sort.key] > b[sort.key] ? 1 : a[sort.key] < b[sort.key] ? -1 : 0) * d)
  }, [logs, ipFilter, method, sort])

  const toggleSort = (key: SortKey) => setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }))
  const arrow = (k: SortKey) => (sort.key === k ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : '')

  const HINTS = ipOk ? t.hints2 : t.hints1
  const askHint = () => {
    if (hints >= HINTS.length) return
    setHints(hints + 1)
    onHint()
  }

  const submit = () => {
    if (solved || locked) return
    if (!ipOk) {
      if (ip.trim() === ANSWER_IP) {
        setIpOk(true)
        setHints(0)
        setTries(0)
        setFeedback({ ok: true, text: t.okIp })
      } else {
        const n = tries + 1
        setTries(n)
        setFeedback({ ok: false, text: t.badIp })
        if (n >= 3 && hints === 0) setHints(1) // a free first hint after 3 misses
        onWrong()
      }
      return
    }
    if (login.trim().toLowerCase() === USER) {
      setSolved(true)
      setFeedback({ ok: true, text: t.okLogin })
    } else {
      setFeedback({ ok: false, text: t.badLogin })
      onWrong()
    }
  }

  const current = ipOk ? login : ip
  const th = (k: SortKey, label: string) => (
    <th scope="col" aria-sort={sort.key === k ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'} className="sticky top-0 bg-[#201b33] p-0 text-left">
      <button type="button" onClick={() => toggleSort(k)} className="block w-full px-2.5 py-1.5 text-left text-indigo-200 focus-visible:ring-2 focus-visible:ring-amber-200 focus-visible:outline-none">
        {label}
        {arrow(k)}
      </button>
    </th>
  )

  return (
    <div className="mt-2">
      <ol className="list-decimal pl-5 text-sm leading-relaxed text-slate-300">
        <li className={ipOk ? 'text-emerald-300 line-through' : 'font-bold text-white'}>{t.steps[0]}</li>
        <li className={solved ? 'text-emerald-300 line-through' : ipOk ? 'font-bold text-white' : ''}>{t.steps[1]}</li>
      </ol>

      <div role="region" aria-label={t.logRegion} className="mt-3 overflow-hidden rounded-xl border border-indigo-300/30 bg-[#15121f] text-[#d9d3f0]">
        <div className="flex justify-between bg-[#201b33] px-3 py-2 font-mono text-xs text-indigo-200">
          <span>archive-access.log</span>
          <span>{t.lines(view.length, logs.length)}</span>
        </div>
        <div className="flex flex-wrap items-end gap-2.5 border-b border-white/10 px-3 py-2">
          <label className="grid gap-0.5 text-[11px] text-indigo-200">
            {t.ip}
            <input value={ipFilter} onChange={(e) => setIpFilter(e.target.value)} placeholder={t.ipPh} className={`${field} w-28`} />
          </label>
          <label className="grid gap-0.5 text-[11px] text-indigo-200">
            {t.method}
            <select value={method} onChange={(e) => setMethod(e.target.value)} className={field}>
              {['ALL', 'GET', 'POST', 'DELETE'].map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className={field}
            onClick={() => {
              setIpFilter('')
              setMethod('ALL')
              setSort({ key: 'time', dir: 'asc' })
            }}
          >
            {t.reset}
          </button>
        </div>
        <div className="max-h-72 overflow-auto">
          <table className="w-full border-collapse font-mono text-[11px] whitespace-nowrap">
            <caption className="sr-only">{t.logRegion}</caption>
            <thead>
              <tr>
                {th('time', t.cols.time)}
                {th('ip', t.cols.ip)}
                {th('method', t.cols.method)}
                <th scope="col" className="sticky top-0 bg-[#201b33] px-2.5 py-1.5 text-left font-normal text-indigo-200">{t.cols.path}</th>
                <th scope="col" className="sticky top-0 bg-[#201b33] px-2.5 py-1.5 text-left font-normal text-indigo-200">{t.cols.code}</th>
                <th scope="col" className="sticky top-0 bg-[#201b33] px-2.5 py-1.5 text-left font-normal text-indigo-200">{t.cols.ua}</th>
              </tr>
            </thead>
            <tbody>
              {view.map((r) => {
                const tok = tokenOf(r.ua)
                return (
                  <tr key={r.id} className="odd:bg-white/[0.03] hover:bg-indigo-400/20">
                    <td className="px-2.5 py-1.5">{r.time}</td>
                    <td className="px-2.5 py-1.5">{r.ip}</td>
                    <td className={`px-2.5 py-1.5 ${r.method === 'DELETE' ? 'font-bold text-rose-300' : ''}`}>{r.method}</td>
                    <td className="px-2.5 py-1.5">{r.path}</td>
                    <td className="px-2.5 py-1.5">{r.status}</td>
                    <td className="max-w-[300px] overflow-hidden px-2.5 py-1.5 text-ellipsis">
                      {r.ua}
                      {tok && (
                        <button
                          type="button"
                          aria-label={t.decodeAria(r.id)}
                          onClick={() => setB64(tok)}
                          className="ml-2 rounded bg-indigo-500 px-1.5 py-0.5 text-[11px] text-white focus-visible:ring-2 focus-visible:ring-amber-200 focus-visible:outline-none"
                        >
                          {t.decode}
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
              {view.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-5 text-center opacity-60">
                    {t.empty}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-3 rounded-xl border border-amber-200/40 bg-amber-100/10 p-3">
        <label htmlFor="v2-b64" className="text-sm font-bold text-amber-100">
          {t.decoder}
        </label>
        <textarea
          id="v2-b64"
          rows={2}
          value={b64}
          onChange={(e) => setB64(e.target.value)}
          spellCheck={false}
          placeholder={t.decoderPh}
          className="mt-1 w-full resize-y rounded border border-dashed border-amber-200/50 bg-black/30 p-2 font-mono text-xs text-white placeholder:text-slate-500"
        />
        <div aria-live="polite" className={`mt-1.5 min-h-10 rounded bg-black/50 p-2 font-mono text-sm break-all ${decoded ? (decoded.ok ? 'text-emerald-300' : 'text-rose-300') : 'text-slate-400'}`}>
          {decoded ? decoded.text : t.result}
        </div>
      </div>

      {!solved ? (
        <div role="group" aria-labelledby="v2-q" className="mt-3 rounded-xl border border-white/20 p-3">
          <label id="v2-q" htmlFor="v2-in" className="text-sm font-bold text-white">
            {ipOk ? t.q2 : t.q1}
          </label>
          <form
            className="mt-2 flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              submit()
            }}
          >
            <input
              id="v2-in"
              key={ipOk ? 'login' : 'ip'}
              value={current}
              onChange={(e) => (ipOk ? setLogin(e.target.value) : setIp(e.target.value))}
              placeholder={ipOk ? t.loginPh : t.ipAnswerPh}
              inputMode={ipOk ? 'text' : 'decimal'}
              autoComplete="off"
              maxLength={24}
              disabled={locked}
              className="min-w-0 flex-1 basis-40 rounded-lg border border-white/30 bg-ink px-3 py-2 tracking-wider text-white placeholder:text-slate-400"
            />
            <button type="submit" disabled={locked || !current.trim()} className={btn}>
              {t.submit}
            </button>
            <button type="button" disabled={locked || hints >= HINTS.length} onClick={askHint} className={btn}>
              💡 {t.hint}
            </button>
          </form>
          {hints > 0 && (
            <ul aria-live="polite" className="mt-2 list-disc pl-5 text-sm text-slate-200">
              {HINTS.slice(0, hints).map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div className="relative mx-auto mt-4 max-w-sm rotate-1 rounded-2xl border-2 border-dashed border-[#b8893b] bg-[#f3e2b3] px-5 py-4 text-center text-[#2a1608] shadow-lg">
          <p className="text-[11px] opacity-70">{t.key}</p>
          <p className="my-1 font-mono text-4xl font-extrabold tracking-[0.12em] text-[#7a2a0e]">{USER}</p>
          <p className="text-xs italic">{t.keepIt}</p>
          <button type="button" data-primary onClick={onSolved} className="mt-3 w-full rounded-full bg-[#2a1608] px-5 py-2 text-sm font-bold text-[#f3e2b3] hover:bg-[#4a2a10] focus-visible:ring-4 focus-visible:ring-amber-400 focus-visible:outline-none">
            {t.next} →
          </button>
        </div>
      )}
      <p role="status" className={`mt-2 min-h-5 text-sm ${feedback?.ok ? 'text-emerald-300' : 'text-rose-300'}`}>
        {feedback && `${feedback.ok ? '✅' : '❌'} ${feedback.text}`}
      </p>
    </div>
  )
}
