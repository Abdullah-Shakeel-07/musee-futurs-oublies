import { useEffect, useRef, useState } from 'react'
import { useT } from '../../i18n'
import { askEcho } from '../../lib/echoClient'
import { hintTarget } from '../../lib/echoFallback'
import { closeEcho } from '../../lib/echoSignals'
import type { EchoIntent, EchoResponse, EchoSource } from '../../lib/contracts'
import { getProgressContext, useMuseumStore } from '../../store/useMuseumStore'
import { useUiStore, type EchoEntry } from '../../store/useUiStore'
import { EchoGlyph } from './EchoGlyph'

const HINT_COOLDOWN_MS = 45_000
const HOW_ECHO_URL = '/echo' // also opened inside the museum (HowEchoModal), so nothing resets
const SHORT_SENTENCES = 3
const SHORT_CHARS = 260

let entryId = 0
const push = (e: Omit<EchoEntry, 'id'>) => useUiStore.setState((s) => ({ echoChat: [...s.echoChat, { ...e, id: ++entryId }] }))

/** The first ~3 sentences of an answer (and whether there is more). Lists / line breaks stay untouched when short. */
function shorten(text: string): { head: string; more: boolean } {
  const parts = text.match(/[^.!?…\n]+[.!?…]*\s*|\n+/g) ?? [text]
  const sentences = parts.filter((p) => p.trim())
  if (sentences.length <= SHORT_SENTENCES && text.length <= SHORT_CHARS * 1.5) return { head: text, more: false }
  let head = ''
  let n = 0
  for (const p of parts) {
    if (p.trim()) n++
    if (n > SHORT_SENTENCES || (head.length + p.length > SHORT_CHARS && head)) break
    head += p
  }
  head = head.trim()
  return head.length < text.trim().length ? { head, more: true } : { head: text, more: false }
}

/** ONE small icon per answer: its colour is the confidence, its glyph the origin (✦ AI / ⌁ offline). */
function StatusIcon({ meta }: { meta: EchoResponse }) {
  const t = useT()
  const [show, setShow] = useState(false)
  const cls = { high: 'border-emerald-400/70 text-emerald-200', medium: 'border-amber-300/70 text-amber-200', low: 'border-rose-300/80 text-rose-200' }[meta.confidence]
  const label = [t.echo.confWord(meta.confidence), meta.aiUsed ? t.echo.modeAi : t.echo.modeOffline, meta.outOfScope ? t.echo.outOfScope : '']
    .filter(Boolean)
    .join(' · ')
  return (
    <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        aria-label={label}
        title={label}
        aria-expanded={show}
        onClick={() => setShow((v) => !v)}
        className={`grid size-6 place-items-center rounded-full border text-[11px] hover:bg-white/10 ${cls}`}
      >
        <span aria-hidden="true">{meta.aiUsed ? '✦' : '⌁'}</span>
      </button>
      {meta.confidence === 'low' && !meta.outOfScope && <span className="text-xs font-semibold text-rose-200">{t.echo.notSure}</span>}
      {meta.hintLevel && <span className="text-xs text-memory">💡 {t.echo.hintCount(meta.hintLevel)}</span>}
      {show && <span className="text-xs text-slate-300">{label}</span>}
    </span>
  )
}

function Sources({ sources }: { sources: EchoSource[] }) {
  const t = useT()
  const found = useMuseumStore((s) => s.fragmentsFound)
  const fragments = sources.filter((s) => s.kind === 'fragment' && found.includes(s.id)) // display guard: found fragments only
  if (!fragments.length) return null
  const open = (id: string) => {
    closeEcho()
    useUiStore.setState({ panel: 'journal', journalFocusId: id })
  }
  return (
    <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-300">
      <span className="sr-only">{t.echo.sources} :</span>
      {fragments.map((s) => (
        <button key={s.id} type="button" onClick={() => open(s.id)} className="rounded-full border border-future/50 px-2 py-0.5 text-future hover:bg-future/10">
          ✦ {s.title}
        </button>
      ))}
    </p>
  )
}

function Answer({ entry, onRetry }: { entry: EchoEntry; onRetry: () => void }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const refusal = !!entry.meta?.outOfScope
  const { head, more } = refusal ? { head: entry.text, more: false } : shorten(entry.text) // a refusal stays one short sentence
  const withheld = !!entry.meta?.spoilerWithheld
  return (
    <li className={`mr-6 rounded-2xl rounded-tl-sm border px-3 py-2 text-sm text-white ${withheld ? 'border-amber-300/60 bg-amber-300/10' : 'border-future/40 bg-future/10'}`}>
      <span className="sr-only">{t.echo.answerFrom} : </span>
      {withheld && <p className="mb-1 font-semibold text-amber-200">🔒 {t.echo.spoilerTitle}</p>}
      <p className="leading-relaxed whitespace-pre-line">{open || !more ? entry.text : `${head}…`}</p>
      {more && (
        <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="mt-1 text-xs font-semibold text-future underline">
          {open ? t.echo.readLess : t.echo.readMore}
        </button>
      )}
      {entry.meta && <StatusIcon meta={entry.meta} />}
      {entry.meta && <Sources sources={entry.meta.sources} />}
      {entry.retry &&
        (confirm ? (
          <div role="alertdialog" aria-label={t.echo.spoilerBtn} className="mt-2 rounded-lg border border-amber-300/50 p-2">
            <p className="text-xs text-amber-100">{t.echo.spoilerAsk}</p>
            <div className="mt-2 flex gap-2">
              <button type="button" onClick={() => { setConfirm(false); onRetry() }} className="rounded-full bg-amber-200 px-3 py-1 text-xs font-semibold text-night hover:bg-white">
                {t.echo.spoilerYes}
              </button>
              <button type="button" autoFocus onClick={() => setConfirm(false)} className="rounded-full border border-white/30 px-3 py-1 text-xs text-white hover:bg-white/10">
                {t.echo.spoilerNo}
              </button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirm(true)} className="mt-2 rounded-full border border-amber-300/70 px-3 py-1 text-xs font-semibold text-amber-100 hover:bg-amber-300/10">
            {t.echo.spoilerBtn}
          </button>
        ))}
    </li>
  )
}

/**
 * ÉCHO: a compact chat in a side drawer (desktop) / bottom sheet (mobile). It is NOT modal: the
 * puzzle underneath stays visible and usable, and the sheet can be minimised to its title bar.
 */
export function EchoPanel() {
  const t = useT()
  const lang = useMuseumStore((s) => s.language)
  const found = useMuseumStore((s) => s.fragmentsFound)
  const silent = useMuseumStore((s) => s.echoSilent)
  const last = useMuseumStore((s) => s.lastDiscoveryId)
  const chips = useMuseumStore((s) => s.chips)
  const chat = useUiStore((s) => s.echoChat)
  const explained = useUiStore((s) => s.explainedId)
  const readyAt = useUiStore((s) => s.echoHintReadyAt)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [mini, setMini] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const log = useRef<HTMLOListElement>(null)
  const root = useRef<HTMLElement>(null)

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])
  const waitSec = Math.max(0, Math.ceil((readyAt - now) / 1000))
  const canExplain = !!last && found.includes(last) && explained !== last

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight })
  }, [chat.length, busy])

  // focus the input on open, give the focus back on close; Escape closes ÉCHO first (it is on top), wherever the focus is
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    root.current?.querySelector<HTMLElement>('[data-primary]')?.focus()
    const onKey = (e: KeyboardEvent) => {
      const u = useUiStore.getState()
      if (u.settingsOpen || u.donateOpen || u.onboardingOpen || u.howOpen) return // that dialog is on top: it closes first
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        closeEcho()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      previous?.focus?.()
    }
  }, [])

  const ask = async (intent: EchoIntent, question: string, opts: { allowSpoilers?: boolean; silentUser?: boolean } = {}) => {
    if (busy) return
    if (intent === 'hint' && Date.now() < useUiStore.getState().echoHintReadyAt) {
      if (!useMuseumStore.getState().spendChips(2)) return // paid, instant hint
    } else if (intent === 'hint') {
      useUiStore.setState({ echoHintReadyAt: Date.now() + HINT_COOLDOWN_MS }) // free hint, then a short wait
    }
    setBusy(true)
    useMuseumStore.getState().markSeen('echo-asked') // ÉCHO has been used: its Journey stop is completed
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

  const chip = 'rounded-full border border-white/40 px-3 py-1 text-xs font-semibold text-white hover:bg-white/10 disabled:opacity-40'
  const hintNoChips = waitSec > 0 && chips < 2
  const hintTitle = waitSec > 0 ? (hintNoChips ? t.echo.hintNoChips : `${t.echo.hintWaiting(waitSec)} · ${t.echo.paidHint}`) : undefined
  const iconBtn = 'grid size-8 place-items-center rounded-full border border-white/30 text-sm text-white hover:bg-white/10'

  return (
    <aside
      ref={root}
      role="dialog"
      aria-modal="false"
      data-echo
      aria-label={t.echo.name}
      className="fixed inset-x-0 bottom-0 z-[60] flex max-h-[46svh] flex-col rounded-t-2xl border border-white/20 bg-night/95 shadow-2xl backdrop-blur sm:inset-x-auto sm:right-3 sm:bottom-3 sm:max-h-[min(540px,calc(100svh-6rem))] sm:w-[360px] sm:rounded-2xl"
    >
      <header className="flex items-center gap-2 border-b border-white/10 px-3 py-2">
        <EchoGlyph size={28} pulse={busy} still={mini} />
        <h2 className="font-display flex-1 text-base font-bold text-white">{t.echo.name}</h2>
        <button
          type="button"
          aria-pressed={!silent}
          aria-label={silent ? t.echo.silenceOff : t.echo.silenceOn}
          title={silent ? t.echo.silenceOff : t.echo.silenceOn}
          onClick={() => useMuseumStore.getState().setEchoSilent(!silent)}
          className={iconBtn}
        >
          <span aria-hidden="true">{silent ? '🔕' : '🔔'}</span>
        </button>
        <button type="button" aria-expanded={!mini} aria-label={mini ? t.echo.expand : t.echo.minimize} title={mini ? t.echo.expand : t.echo.minimize} onClick={() => setMini((v) => !v)} className={iconBtn}>
          <span aria-hidden="true">{mini ? '▴' : '▾'}</span>
        </button>
        <button type="button" aria-label={t.closePanel} title={t.closePanel} onClick={closeEcho} className={iconBtn}>
          <span aria-hidden="true">✕</span>
        </button>
      </header>

      <div hidden={mini} className="flex min-h-0 flex-1 flex-col px-3 pb-3">
        <ol ref={log} aria-label={t.echo.logLabel} aria-live="polite" aria-relevant="additions" className="mt-2 min-h-24 flex-1 space-y-2 overflow-y-auto pr-1">
          <li className="mr-6 rounded-2xl rounded-tl-sm border border-future/40 bg-future/10 px-3 py-2 text-sm text-white">
            <span className="sr-only">{t.echo.answerFrom} : </span>
            {t.echo.firstLine}
          </li>
          {chat.map((e) =>
            e.role === 'user' ? (
              <li key={e.id} className="ml-8 rounded-2xl rounded-tr-sm bg-white/15 px-3 py-2 text-right text-sm text-white">
                <span className="sr-only">{t.echo.you} : </span>
                {e.text}
              </li>
            ) : (
              <Answer key={e.id} entry={e} onRetry={() => void ask(e.retry!.intent, e.retry!.question, { allowSpoilers: true, silentUser: true })} />
            ),
          )}
          {busy && (
            <li role="status" className="mr-6 rounded-2xl border border-future/30 px-3 py-2 text-sm text-slate-300">
              {t.echo.thinking}
            </li>
          )}
        </ol>

        {chat.length === 0 && (
          <div role="group" aria-label={t.echo.tryLabel} className="mt-2 flex flex-wrap gap-1.5">
            {/* the first two are the Hint / Recap quick actions worded as questions; only the third is a free question */}
            {([[t.echo.s1, 'hint'], [t.echo.s2, 'recap'], [t.echo.s3, 'chat']] as [string, EchoIntent][]).map(([s, intent]) => (
              <button key={s} type="button" disabled={busy} onClick={() => ask(intent, s)} className="rounded-full border border-white/20 px-2.5 py-1 text-xs text-slate-100 hover:bg-white/10">
                {s}
              </button>
            ))}
          </div>
        )}

        <div role="group" aria-label={t.echo.quickLabel} className="mt-2 flex flex-wrap gap-1.5">
          <button type="button" disabled={busy || hintNoChips} className={chip} onClick={() => ask('hint', t.echo.hint)} title={hintTitle} aria-label={hintTitle ? `${t.echo.chipHint} (${hintTitle})` : undefined}>
            💡 {t.echo.chipHint}
            {waitSec > 0 && <span className="ml-1 font-normal text-memory">· 2 🪙</span>}
          </button>
          <button type="button" disabled={busy} className={chip} onClick={() => ask('next', t.echo.next)}>
            🧭 {t.echo.chipNext}
          </button>
          <button type="button" disabled={busy} className={chip} onClick={() => ask('recap', t.echo.recap)}>
            📓 {t.echo.chipRecap}
          </button>
          {canExplain && (
            <button type="button" disabled={busy} className={`${chip} border-future/70 text-future`} onClick={() => ask('explain', t.echo.explain)}>
              ✦ {t.echo.chipExplain}
            </button>
          )}
        </div>

        <form onSubmit={submit} className="mt-2 flex gap-2">
          <label htmlFor="echo-input" className="sr-only">
            {t.echo.inputLabel}
          </label>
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
        </form>

        <p className="mt-2 text-center text-xs text-slate-300">
          <a
            href={HOW_ECHO_URL}
            onClick={(e) => {
              e.preventDefault()
              useUiStore.setState({ howOpen: true })
            }}
            className="underline hover:text-white"
          >
            {t.echo.how}
          </a>
        </p>
      </div>
    </aside>
  )
}
