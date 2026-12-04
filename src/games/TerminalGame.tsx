/*
 * Challenge: CURL-MOI ÇA — the Archive Terminal.
 * A real little terminal: type the same `curl` commands you would type on your computer.
 * They go to the same server code (/api/curl), so the text is exactly what a real terminal gets,
 * for the signed-in profile. When the panel opens it runs the home screen by itself.
 * The first answer to a command the visitor types gives the secret fragment.
 */
import { useEffect, useRef, useState } from 'react'
import { useMotionOff } from '../hooks/useMotionOff'
import { refreshFromServer } from '../lib/progressSync'
import { copyText } from '../lib/share'
import { refreshSharedMemory } from '../lib/sharedMemory'
import { ansiRuns, parseCommand, SITE_HOST } from '../lib/webTerminal'
import { useMuseumStore } from '../store/useMuseumStore'
import { useProfileSession } from '../store/profileSession'
import type { GameProps } from './types'

const SITE_URL = `https://${SITE_HOST}`
export const CURL_COMMAND = `curl -sL ${SITE_HOST}`

const TEXT = {
  fr: {
    label: 'Terminal des Archives',
    story: 'Le terminal se souvient de ce que le navigateur oublie. Tout ce que vous restaurez ici apparaît aussi dans le musée.',
    placeholder: 'Tapez une commande puis Entrée (help pour l’aide)',
    copy: 'Copier',
    copied: 'Copié',
    commands: 'Commandes à copier',
    tip: 'Dans un vrai terminal : copiez une commande et collez-la. Windows : curl.exe.',
    homeReady: 'L’écran d’accueil du musée est affiché.',
    won: 'Le musée a répondu : fragment trouvé.',
    labels: ['1 · Accueil du musée', '2 · Restaurer un souvenir (POST)', '3 · Voir le changement', 'Le journal secret', 'Toute la frise 2006–2046'],
    help: [
      'COMMANDES',
      '  curl -sL SITE                        accueil et liste des commandes',
      '  curl -sL SITE/timeline               toute la frise 2006-2046',
      '  curl -sL SITE/exhibit/<id>           une œuvre (les id sont dans /timeline)',
      '  curl -sL SITE/memory                 la mémoire du futur',
      '  curl -sL SITE/journal                le journal secret',
      '  curl -X POST -d action=listen SITE/exhibit/<id>/restore',
      '                                       restaurer un souvenir (visible sur le site)',
      '  curl -sL SITE/en/…                   en anglais',
      '  clear                                vider l’écran',
    ],
  },
  en: {
    label: 'Archive Terminal',
    story: 'The terminal remembers what the browser forgets. Everything you restore here also appears in the museum.',
    placeholder: 'Type a command then Enter (help for help)',
    copy: 'Copy',
    copied: 'Copied',
    commands: 'Commands to copy',
    tip: 'In a real terminal: copy a command and paste it. Windows: curl.exe.',
    homeReady: 'The museum home screen is displayed.',
    won: 'The museum answered: fragment found.',
    labels: ['1 · Museum home', '2 · Restore a memory (POST)', '3 · See the change', 'The secret journal', 'The whole 2006–2046 timeline'],
    help: [
      'COMMANDS',
      '  curl -sL SITE                        home and list of commands',
      '  curl -sL SITE/timeline               the whole 2006-2046 timeline',
      '  curl -sL SITE/exhibit/<id>           one exhibit (ids are in /timeline)',
      '  curl -sL SITE/memory                 the memory of the future',
      '  curl -sL SITE/journal                the secret journal',
      '  curl -X POST -d action=listen SITE/exhibit/<id>/restore',
      '                                       restore a memory (visible on the website)',
      '  curl -sL SITE/fr/…                   in French',
      '  clear                                clear the screen',
    ],
  },
}

type Line = { kind: 'in' | 'out' | 'err'; text: string }

const FLAGS = '-sL --max-time 10'
/** The jury's commands, in order, then two extras. */
const COMMANDS = [
  `curl ${FLAGS} ${SITE_URL}`,
  `curl ${FLAGS} -X POST -d action=listen ${SITE_URL}/exhibit/f2035-mars/restore`,
  `curl ${FLAGS} ${SITE_URL}/memory`,
  `curl ${FLAGS} ${SITE_URL}/journal`,
  `curl ${FLAGS} ${SITE_URL}/timeline`,
]

/** Shown like the real terminal: a long command breaks before its URL, with a trailing " \". */
function display(cmd: string): string {
  if (cmd.length + 2 <= 64) return `$ ${cmd}`
  const i = cmd.lastIndexOf(' ')
  return `$ ${cmd.slice(0, i)} \\\n  ${cmd.slice(i + 1)}`
}

const sleep = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms))

/** "Zoé Martin" → "zoe", "" → "voyageur" */
function promptName(playerName: string): string {
  const first = playerName.trim().split(/\s+/)[0] ?? ''
  const slug = first.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')
  return slug || 'voyageur'
}

export function TerminalGame({ onWin, won, lang }: GameProps) {
  const t = TEXT[lang]
  const off = useMotionOff()
  const profile = useProfileSession((s) => s.profile)
  const playerName = useMuseumStore((s) => s.playerName)
  const [lines, setLines] = useState<Line[]>([])
  const [typing, setTyping] = useState<string | null>(null)
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const [animating, setAnimating] = useState(false)
  const [announce, setAnnounce] = useState('')
  const history = useRef<string[]>([])
  const cursor = useRef(-1)
  const screen = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const mounted = useRef(false)
  const started = useRef(false)
  const skip = useRef(false)
  const prompt = `${promptName(playerName)}@archives:~$`

  useEffect(() => {
    const el = screen.current
    if (el) el.scrollTop = el.scrollHeight
  }, [lines, typing, busy])

  const add = (...l: Line[]) => setLines((prev) => [...prev, ...l])

  /** Fetches the museum's answer for a command. Returns its text lines, or null if nothing was fetched. */
  async function request(line: string): Promise<{ out: Line[]; ok: boolean }> {
    const cmd = parseCommand(line, lang, profile)
    if (cmd.kind === 'clear') {
      setLines([])
      return { out: [], ok: false }
    }
    if (cmd.kind === 'help') return { out: t.help.map((text) => ({ kind: 'out' as const, text: text.replaceAll('SITE', SITE_URL) })), ok: false }
    if (cmd.kind === 'error') return { out: [{ kind: 'err', text: cmd.message }], ok: false }
    if (cmd.kind !== 'curl') return { out: [], ok: false }
    try {
      const { method, url, body } = cmd.request
      const res = await fetch(url, {
        method,
        body,
        headers: { accept: 'text/plain', ...(body ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) },
        credentials: 'same-origin',
        cache: 'no-store',
      })
      const type = res.headers.get('content-type') ?? ''
      if (!type.includes('text/plain'))
        return { out: [{ kind: 'err', text: 'curl: (7) Failed to connect: the museum server is not reachable here.' }], ok: false }
      const text = (await res.text()).replace(/\n+$/, '')
      // A restore made here is saved on the server: show it in the museum right away.
      if (res.ok && method === 'POST') void Promise.all([refreshSharedMemory(), refreshFromServer()])
      return { out: text.split('\n').map((l) => ({ kind: 'out' as const, text: l })), ok: res.ok }
    } catch {
      return { out: [{ kind: 'err', text: 'curl: (7) Failed to connect to the museum server.' }], ok: false }
    }
  }

  /** Shows output; animated = a few lines at a time (a click on the screen shows it all at once). */
  async function reveal(out: Line[], animated: boolean) {
    if (!animated || off) return add(...out)
    for (let i = 0; i < out.length && mounted.current; i += 4) {
      if (skip.current) {
        add(...out.slice(i))
        return
      }
      add(...out.slice(i, i + 4))
      await sleep(22)
    }
  }

  async function run(raw: string) {
    const line = raw.trim()
    add({ kind: 'in', text: `${prompt} ${line}` })
    if (!line) return
    history.current.push(line)
    cursor.current = history.current.length
    setBusy(true)
    try {
      const { out, ok } = await request(line)
      add(...out)
      if (ok && !won) onWin() // only a command the visitor typed unlocks the secret fragment
    } finally {
      setBusy(false)
      input.current?.focus()
    }
  }

  // Opening the panel: type the root command, show the home screen, then wait for input.
  useEffect(() => {
    mounted.current = true
    if (!started.current) {
      started.current = true
      void (async () => {
        const cmd = `curl ${FLAGS} ${SITE_URL}`
        setAnimating(true)
        setBusy(true)
        const pending = request(cmd) // fetch while the command is being typed
        if (off) {
          setTyping(null)
        } else {
          for (let i = 1; i <= cmd.length && mounted.current; i++) {
            if (skip.current) break
            setTyping(cmd.slice(0, i))
            await sleep(i < 6 ? 60 : 16)
          }
          await sleep(skip.current ? 0 : 160)
        }
        if (!mounted.current) return
        setTyping(null)
        add({ kind: 'in', text: `${prompt} ${cmd}` })
        const { out } = await pending
        await reveal(out, true)
        if (!mounted.current) return
        setAnimating(false)
        setBusy(false)
        setAnnounce(t.homeReady)
        input.current?.focus()
      })()
    }
    return () => {
      mounted.current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const submit = () => {
    if (busy) return
    const v = value
    setValue('')
    void run(v)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      submit()
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (history.current.length === 0) return
      cursor.current = Math.max(0, cursor.current - 1)
      setValue(history.current[cursor.current] ?? '')
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      cursor.current = Math.min(history.current.length, cursor.current + 1)
      setValue(history.current[cursor.current] ?? '')
    } else if (e.key.toLowerCase() === 'l' && e.ctrlKey) {
      e.preventDefault()
      setLines([])
    }
  }

  const [copiedCmd, setCopiedCmd] = useState<string | null>(null)
  const copyCmd = async (c: string) => {
    if (await copyText(c)) {
      setCopiedCmd(c)
      setAnnounce(`${t.copied}`)
      window.setTimeout(() => setCopiedCmd((x) => (x === c ? null : x)), 1500)
    }
  }

  return (
    <div className="term">
      <p className="mb-3 text-sm leading-relaxed text-slate-200">{t.story}</p>
      <div
        role="group"
        aria-label={t.label}
        className="term-box border border-slate-700 bg-black font-mono text-[12px] leading-[1.4] text-slate-200"
        onClick={() => {
          if (animating) skip.current = true
          input.current?.focus()
        }}
      >
        <div
          ref={screen}
          role="log"
          aria-live={animating ? 'off' : 'polite'}
          aria-busy={animating}
          aria-label={t.label}
          tabIndex={0}
          className="h-[min(50svh,24rem)] overflow-auto p-3"
        >
          {lines.map((l, i) => (
            <pre key={i} className={`m-0 font-mono whitespace-pre ${l.kind === 'in' ? 'text-slate-100' : l.kind === 'err' ? 'text-red-300' : ''}`}>
              {l.kind === 'out'
                ? ansiRuns(l.text).map((r, j) => (
                    <span key={j} style={{ color: r.color, fontWeight: r.bold ? 700 : undefined, opacity: r.dim ? 0.6 : undefined }}>
                      {r.text}
                    </span>
                  ))
                : l.text || ' '}
            </pre>
          ))}
          {typing !== null && (
            <pre aria-hidden="true" className="m-0 font-mono whitespace-pre text-slate-100">
              <span className="text-green-400">{prompt}</span> {typing}
              <span className="text-green-400">▍</span>
            </pre>
          )}
          {busy && !animating && <p className="text-slate-500">…</p>}
        </div>
        <label className="flex items-center gap-2 border-t border-slate-800 px-3 py-2">
          <span aria-hidden="true" className="shrink-0 text-green-400">{prompt}</span>
          <span className="sr-only">{t.label}</span>
          <input
            ref={input}
            data-primary
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={onKeyDown}
            disabled={busy}
            placeholder={t.placeholder}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            aria-label={t.label}
            className="min-w-0 flex-1 bg-transparent font-mono text-[12px] text-white caret-green-400 outline-none placeholder:text-slate-500"
          />
        </label>
      </div>

      <h3 className="mt-4 text-xs font-semibold tracking-widest text-slate-300 uppercase">{t.commands}</h3>
      <ul className="mt-2 flex flex-col gap-2">
        {COMMANDS.map((c, i) => (
          <li key={c} className="border border-slate-700 bg-black">
            <p className="px-3 pt-1.5 text-[11px] text-slate-400">{t.labels[i]}</p>
            <div className="flex items-start gap-2 py-1 pr-1 pl-3">
              <code className="min-w-0 flex-1 py-1 font-mono text-[12px] leading-snug break-all whitespace-pre-wrap text-slate-100">{display(c)}</code>
              <button
                type="button"
                onClick={() => void copyCmd(c)}
                aria-label={`${t.copy} : ${c}`}
                className="shrink-0 border border-slate-500 px-3 py-1 text-xs font-semibold text-slate-100 hover:bg-white/10"
              >
                {copiedCmd === c ? `✓ ${t.copied}` : t.copy}
              </button>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-slate-300">{t.tip}</p>
      <p role="status" aria-live="polite" className="sr-only">{announce}</p>
      {won && <p className="mt-3 text-xs text-future">✓ {t.won}</p>}
    </div>
  )
}
