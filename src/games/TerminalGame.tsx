/*
 * Challenge: CURL-MOI ÇA — the Archive Terminal.
 * A real little terminal: type the same `curl` commands you would type on your computer.
 * They go to the same server code (/api/curl), so the text is exactly what a real terminal gets,
 * for the signed-in profile. The first answer from the museum gives the secret fragment.
 */
import { useEffect, useRef, useState } from 'react'
import { copyText } from '../lib/share'
import { ansiRuns, parseCommand, SITE_HOST } from '../lib/webTerminal'
import { useProfileSession } from '../store/profileSession'
import type { GameProps } from './types'

export const CURL_COMMAND = `curl -sL ${SITE_HOST}`

const TEXT = {
  fr: {
    label: 'Terminal des Archives',
    prompt: 'Tapez une commande, puis Entrée (help pour l’aide).',
    copy: 'Copier',
    commands: 'Commandes à copier',
    copied: 'Copié !',
    won: 'Le musée a répondu : fragment trouvé.',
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
    prompt: 'Type a command, then Enter (help for help).',
    copy: 'Copy',
    commands: 'Commands to copy',
    copied: 'Copied!',
    won: 'The museum answered: fragment found.',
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

export function TerminalGame({ onWin, won, lang }: GameProps) {
  const t = TEXT[lang]
  const profile = useProfileSession((s) => s.profile)
  const [lines, setLines] = useState<Line[]>([])
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const history = useRef<string[]>([])
  const cursor = useRef(-1)
  const screen = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const prompt = `${profile ?? 'visiteur'}@archives:~$`

  useEffect(() => {
    const el = screen.current
    if (el) el.scrollTop = el.scrollHeight
  }, [lines, busy])

  const add = (...l: Line[]) => setLines((prev) => [...prev, ...l])

  async function run(raw: string) {
    const line = raw.trim()
    add({ kind: 'in', text: `${prompt} ${line}` })
    if (!line) return
    history.current.push(line)
    cursor.current = history.current.length
    const cmd = parseCommand(line, lang, profile)
    if (cmd.kind === 'clear') return setLines([])
    if (cmd.kind === 'help') return add(...t.help.map((text) => ({ kind: 'out' as const, text: text.replaceAll('SITE', SITE_HOST) })))
    if (cmd.kind === 'error') return add({ kind: 'err', text: cmd.message })
    if (cmd.kind !== 'curl') return
    setBusy(true)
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
      if (!type.includes('text/plain')) {
        add({ kind: 'err', text: 'curl: (7) Failed to connect: the museum server is not reachable here.' })
      } else {
        const text = (await res.text()).replace(/\n+$/, '')
        add(...text.split('\n').map((l) => ({ kind: 'out' as const, text: l })))
        if (res.ok && !won) onWin()
      }
    } catch {
      add({ kind: 'err', text: 'curl: (7) Failed to connect to the museum server.' })
    } finally {
      setBusy(false)
      input.current?.focus()
    }
  }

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

  const commands = [
    `curl -sL ${SITE_HOST}`,
    `curl -sL ${SITE_HOST}/timeline`,
    `curl -sL ${SITE_HOST}/journal`,
    `curl -sL ${SITE_HOST}/memory`,
    `curl -sL -X POST -d action=listen ${SITE_HOST}/exhibit/f2035-mars/restore`,
  ]
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null)
  const copyCmd = async (c: string) => {
    if (await copyText(c)) {
      setCopiedCmd(c)
      window.setTimeout(() => setCopiedCmd((x) => (x === c ? null : x)), 1500)
    }
  }

  return (
    <div className="term">
      <div
        role="group"
        aria-label={t.label}
        className="term-box border border-slate-700 bg-black font-mono text-[12px] leading-[1.4] text-slate-200"
        onClick={() => input.current?.focus()}
      >
        <div ref={screen} role="log" aria-live="polite" tabIndex={0} className="h-[min(50svh,24rem)] overflow-auto p-3">
          <p className="text-slate-500">{t.prompt}</p>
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
          {busy && <p className="text-slate-500">…</p>}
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
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            aria-label={t.label}
            className="min-w-0 flex-1 bg-transparent font-mono text-[12px] text-white caret-green-400 outline-none"
          />
        </label>
      </div>

      <h3 className="mt-4 text-xs font-semibold tracking-widest text-slate-300 uppercase">{t.commands}</h3>
      <ul className="mt-2 flex flex-col gap-1.5">
        {commands.map((c) => (
          <li key={c} className="flex items-center gap-2 border border-slate-700 bg-black py-1 pr-1 pl-3">
            <code className="min-w-0 flex-1 overflow-x-auto font-mono text-[12px] whitespace-nowrap text-slate-100">$ {c}</code>
            <button
              type="button"
              onClick={() => void copyCmd(c)}
              aria-label={`${t.copy} : ${c}`}
              className="shrink-0 border border-slate-500 px-3 py-1 text-xs font-semibold text-slate-100 hover:bg-white/10"
            >
              {copiedCmd === c ? t.copied : t.copy}
            </button>
          </li>
        ))}
      </ul>
      {won && <p className="mt-3 text-xs text-future">✓ {t.won}</p>}
    </div>
  )
}
