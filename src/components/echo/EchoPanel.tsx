import { useEffect, useRef, useState } from 'react'
import { useT } from '../../i18n'
import { askEcho } from '../../lib/echoClient'
import { hintTarget } from '../../lib/echoFallback'
import { closeEcho } from '../../lib/echoSignals'
import type { EchoIntent, EchoResponse, EchoSource } from '../../lib/contracts'
import { getProgressContext, useMuseumStore } from '../../store/useMuseumStore'
import { useUiStore, type EchoEntry } from '../../store/useUiStore'
import { PanelShell } from '../scenes/PanelShell'
import { EchoGlyph } from './EchoGlyph'

const HINT_COOLDOWN_MS = 45_000
const HOW_ECHO_URL = '/echo' // page built in F6

let entryId = 0
const push = (e: Omit<EchoEntry, 'id'>) => useUiStore.setState((s) => ({ echoChat: [...s.echoChat, { ...e, id: ++entryId }] }))
const badge = 'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold'

function Badges({ meta }: { meta: EchoResponse }) {
  const t = useT()
  const conf = {
    high: { icon: '✔', text: t.echo.confHigh, cls: 'border-emerald-400/60 text-emerald-200' },
    medium: { icon: '◐', text: t.echo.confMedium, cls: 'border-amber-300/60 text-amber-200' },
    low: { icon: '⚠', text: t.echo.confLow, cls: 'border-rose-300/70 text-rose-200' },
  }[meta.confidence]
  return (
    <p className="mt-2 flex flex-wrap items-center gap-1.5">
      <span className={`${badge} ${conf.cls}`}>
        <span aria-hidden="true">{conf.icon}</span> {conf.text}
      </span>
      {meta.aiUsed ? (
        <span className={`${badge} border-future/60 text-future`}>
          <span aria-hidden="true">✦</span> {t.echo.ai}
        </span>
      ) : (
        <span className={`${badge} border-slate-400/50 text-slate-300`}>
          <span aria-hidden="true">⌁</span> {t.echo.offline}
        </span>
      )}
      {meta.hintLevel && (
        <span className={`${badge} border-memory/60 text-memory`}>
          <span aria-hidden="true">💡</span> {t.echo.hintCount(meta.hintLevel)}
        </span>
      )}
      {meta.outOfScope && (
        <span className={`${badge} border-slate-400/50 text-slate-300`}>
          <span aria-hidden="true">📡</span> {t.echo.outOfScope}
        </span>
      )}
    </p>
  )
}

function Sources({ sources }: { sources: EchoSource[] }) {
  const t = useT()
  if (!sources.length) return null
  const open = (id: string) => {
    closeEcho()
    useUiStore.setState({ panel: 'journal', journalFocusId: id })
  }
  return (
    <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-300">
      <span>{t.echo.sources} :</span>
      {sources.map((s) =>
        s.kind === 'fragment' ? (
          <button key={s.kind + s.id} type="button" onClick={() => open(s.id)} className="rounded-full border border-future/50 px-2 py-0.5 text-future hover:bg-future/10">
            ✦ {s.title}
          </button>
        ) : (
          <span key={s.kind + s.id} className="rounded-full border border-white/20 px-2 py-0.5">
            {s.title}
          </span>
        ),
      )}
    </p>
  )
}

/** ÉCHO's dialog: 4 quick actions, a free question, answers with confidence / origin badges. */
export function EchoPanel() {
  const t = useT()
  const lang = useMuseumStore((s) => s.language)
  const found = useMuseumStore((s) => s.fragmentsFound)
  const hintsUsed = useMuseumStore((s) => s.hintsUsed)
  const silent = useMuseumStore((s) => s.echoSilent)
  const last = useMuseumStore((s) => s.lastDiscoveryId)
  const chat = useUiStore((s) => s.echoChat)
  const explained = useUiStore((s) => s.explainedId)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmId, setConfirmId] = useState<number | null>(null)
  const chips = useMuseumStore((s) => s.chips)
  const readyAt = useUiStore((s) => s.echoHintReadyAt)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])
  const waitSec = Math.max(0, Math.ceil((readyAt - now) / 1000))
  const log = useRef<HTMLOListElement>(null)

  const puzzle = hintTarget(getProgressContext())
  const used = puzzle ? Math.min(3, hintsUsed[puzzle] ?? 0) : 0
  const canExplain = !!last && found.includes(last) && explained !== last

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight })
  }, [chat.length, busy])

  const ask = async (intent: EchoIntent, question: string, opts: { allowSpoilers?: boolean; silentUser?: boolean } = {}) => {
    if (busy) return
    if (intent === 'hint' && Date.now() < useUiStore.getState().echoHintReadyAt) {
      if (!useMuseumStore.getState().spendChips(2)) return // paid, instant hint
    } else if (intent === 'hint') {
      useUiStore.setState({ echoHintReadyAt: Date.now() + HINT_COOLDOWN_MS }) // free hint, then a short wait
    }
    setBusy(true)
    const history = useUiStore.getState().echoChat.map((e) => ({ role: e.role, content: e.text }))
    if (!opts.silentUser) push({ role: 'user', text: question })
    const target = hintTarget(getProgressContext())
    const res = await askEcho({ lang, intent, messages: [...history, { role: 'user', content: question }], allowSpoilers: opts.allowSpoilers })
    push({ role: 'assistant', text: res.answer, meta: res, retry: res.spoilerWithheld ? { intent, question } : undefined })
    const m = useMuseumStore.getState()
    if (intent === 'hint' && res.hintLevel && target && (m.hintsUsed[target] ?? 0) < res.hintLevel) m.useHint(target)
    if (intent === 'explain' && m.lastDiscoveryId) useUiStore.setState({ explainedId: m.lastDiscoveryId })
    setBusy(false)
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const q = text.trim().slice(0, 300)
    if (!q) return
    setText('')
    void ask('chat', q)
  }

  const quick = 'rounded-full border border-white/40 px-3 py-1.5 text-sm font-semibold text-white hover:bg-white/10 disabled:opacity-40'
  const suggestions = [t.echo.s1, t.echo.s2, t.echo.s3]
  const suggestionIntent: EchoIntent[] = ['chat', 'chat', 'chat']

  return (
    <PanelShell title={t.echo.name} icon="◉" onClose={closeEcho} initial="[data-primary]" isEcho>
      <div className="flex items-center gap-3">
        <EchoGlyph size={44} pulse={busy} />
        <p className="text-sm text-slate-200">{t.echo.intro}</p>
      </div>

      <div role="group" aria-label={t.echo.quickLabel} className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy || (waitSec > 0 && chips < 2)}
          className={quick}
          onClick={() => ask('hint', t.echo.hint)}
          title={waitSec > 0 ? (chips < 2 ? t.echo.hintNoChips : t.echo.hintWaiting(waitSec)) : undefined}
        >
          💡 {waitSec > 0 ? t.echo.hintInstant : t.echo.hint}
          {used > 0 && <span className="ml-1 text-xs font-normal text-memory">({t.echo.hintCount(used)})</span>}
        </button>
        <button type="button" disabled={busy} className={quick} onClick={() => ask('recap', t.echo.recap)}>
          📓 {t.echo.recap}
        </button>
        <button type="button" disabled={busy} className={quick} onClick={() => ask('next', t.echo.next)}>
          🧭 {t.echo.next}
        </button>
        {canExplain && (
          <button type="button" disabled={busy} className={`${quick} border-future/70 text-future`} onClick={() => ask('explain', t.echo.explain)}>
            ✦ {t.echo.explain}
          </button>
        )}
      </div>

      {waitSec > 0 && (
        <p className="mt-2 text-xs text-slate-300">
          {t.echo.hintWaiting(waitSec)} · 🪙 {chips}
        </p>
      )}

      <ol ref={log} aria-label={t.echo.logLabel} aria-live="polite" aria-relevant="additions" className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
        {chat.map((e) =>
          e.role === 'user' ? (
            <li key={e.id} className="ml-8 rounded-xl bg-white/10 px-3 py-2 text-sm text-white">
              <span className="sr-only">{t.echo.you} : </span>
              {e.text}
            </li>
          ) : (
            <li
              key={e.id}
              className={`mr-4 rounded-xl border p-3 text-sm text-white ${e.meta?.spoilerWithheld ? 'border-amber-300/60 bg-amber-300/10' : 'border-future/40 bg-future/10'}`}
            >
              <span className="sr-only">{t.echo.answerFrom} : </span>
              {e.meta?.spoilerWithheld && <p className="mb-1 font-semibold text-amber-200">🔒 {t.echo.spoilerTitle}</p>}
              <p className="leading-relaxed">{e.text}</p>
              {e.meta && <Badges meta={e.meta} />}
              {e.meta && <Sources sources={e.meta.sources} />}
              {e.retry &&
                (confirmId === e.id ? (
                  <div role="alertdialog" aria-label={t.echo.spoilerBtn} className="mt-2 rounded-lg border border-amber-300/50 p-2">
                    <p className="text-xs text-amber-100">{t.echo.spoilerAsk}</p>
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmId(null)
                          void ask(e.retry!.intent, e.retry!.question, { allowSpoilers: true, silentUser: true })
                        }}
                        className="rounded-full bg-amber-200 px-3 py-1 text-xs font-semibold text-night hover:bg-white"
                      >
                        {t.echo.spoilerYes}
                      </button>
                      <button type="button" autoFocus onClick={() => setConfirmId(null)} className="rounded-full border border-white/30 px-3 py-1 text-xs text-white hover:bg-white/10">
                        {t.echo.spoilerNo}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button type="button" onClick={() => setConfirmId(e.id)} className="mt-2 rounded-full border border-amber-300/70 px-3 py-1 text-xs font-semibold text-amber-100 hover:bg-amber-300/10">
                    {t.echo.spoilerBtn}
                  </button>
                ))}
            </li>
          ),
        )}
        {busy && (
          <li role="status" className="mr-4 rounded-xl border border-future/30 p-3 text-sm text-slate-300">
            {t.echo.thinking}
          </li>
        )}
      </ol>

      {chat.length === 0 && (
        <div className="mt-3">
          <p className="text-xs text-slate-300">{t.echo.tryLabel}</p>
          <ul className="mt-1 flex flex-col gap-1.5">
            {suggestions.map((s, i) => (
              <li key={s}>
                <button type="button" disabled={busy} onClick={() => ask(suggestionIntent[i], s)} className="w-full rounded-xl border border-white/20 px-3 py-2 text-left text-sm text-slate-100 hover:bg-white/10">
                  “{s}”
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <form onSubmit={submit} className="mt-3">
        <label htmlFor="echo-input" className="block text-xs font-semibold text-slate-200">
          {t.echo.inputLabel}
        </label>
        <div className="mt-1 flex gap-2">
          <input
            id="echo-input"
            data-primary
            value={text}
            maxLength={300}
            autoComplete="off"
            onChange={(e) => setText(e.target.value)}
            placeholder={t.echo.inputPlaceholder}
            className="min-w-0 flex-1 rounded-lg border border-white/30 bg-ink px-3 py-2 text-sm text-white placeholder:text-slate-400"
          />
          <button type="submit" disabled={busy || !text.trim()} className="rounded-full bg-memory px-4 py-2 text-sm font-semibold text-night hover:bg-white disabled:opacity-40">
            {t.echo.send}
          </button>
        </div>
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs text-slate-300">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={silent} onChange={(e) => useMuseumStore.getState().setEchoSilent(e.target.checked)} />
          {t.echo.silence}
        </label>
        <a href={HOW_ECHO_URL} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">
          {t.echo.how}
        </a>
      </div>
    </PanelShell>
  )
}
