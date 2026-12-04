import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { EXHIBITS, getExhibit } from '../data/exhibits'
import { glitch } from '../lib/glitch'
import { goToExhibit } from '../lib/navigate'
import { exhibitUrl } from '../lib/deeplink'
import { shareOrCopy } from '../lib/share'
import { useT } from '../i18n'
import { INITIAL_MEMORY, useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'
import { ROOM_COLORS } from '../three/layout'
import type { Exhibit } from '../types'
import { CardSparkles } from './CardSparkles'
import { Quiz } from './Quiz'
import { SharedMemoryLine } from './SharedMemory'

const READ_REWARD = 15
const LISTEN_REWARD = 25

const action =
  'inline-flex items-center gap-1.5 rounded-full border border-white/25 px-3.5 py-1.5 text-sm font-medium text-slate-100 transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50'

/**
 * One exhibit. `detail` is the roomy layout used in the 3D overlay: big icon,
 * full text and the "what this made possible" list.
 */
export function ExhibitCard({ exhibit, detail = false }: { exhibit: Exhibit; detail?: boolean }) {
  const t = useT()
  const lang = useMuseumStore((s) => s.language)
  const readable = useMuseumStore((s) => s.readableMode)
  const score = useMuseumStore((s) => s.memory[exhibit.id] ?? INITIAL_MEMORY)
  const done = useMuseumStore((s) => s.done)
  const donated = useMuseumStore((s) => s.donated)
  const claimReward = useMuseumStore((s) => s.claimReward)
  const restore = useMuseumStore((s) => s.restore)
  const chips = useMuseumStore((s) => s.chips)
  const markVisited = useMuseumStore((s) => s.markVisited)
  const announce = useUiStore((s) => s.announce)
  const highlighted = useUiStore((s) => s.highlightId === exhibit.id)
  const fresh = useUiStore((s) => s.freshId === exhibit.id)

  const isFuture = exhibit.era === 'future'
  const fx = isFuture && !readable // fading + glitch effects
  const title = exhibit.title[lang]
  const root = exhibit.roots ? getExhibit(exhibit.roots) : undefined
  // past exhibits: the futures that grew from them
  const children = !isFuture
    ? [...EXHIBITS, ...donated].filter((e) => e.roots === exhibit.id)
    : []

  const [expanded, setExpanded] = useState(false)
  const [quizOpen, setQuizOpen] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window
  const ref = useRef<HTMLElement>(null)

  // Stop speaking if the card goes away
  useEffect(() => () => {
    if (canSpeak) window.speechSynthesis.cancel()
  }, [canSpeak])

  // "Visited" = the card stayed in view for a moment (2D list and 3D overlay alike)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let timer = 0
    const io = new IntersectionObserver(
      ([entry]) => {
        window.clearTimeout(timer)
        if (entry.isIntersecting) timer = window.setTimeout(() => markVisited(exhibit.id), 1500)
      },
      { threshold: 0.4 },
    )
    io.observe(el)
    return () => {
      io.disconnect()
      window.clearTimeout(timer)
    }
  }, [exhibit.id, markVisited])

  const reward = (key: string, amount: number) => {
    if (claimReward(key, exhibit.id, amount) > 0) announce(`${t.gained(amount)} — ${title}`)
  }

  const readDone = !!done[`read:${exhibit.id}`]
  const onRead = () => {
    setExpanded((v) => !v)
    reward(`read:${exhibit.id}`, READ_REWARD)
  }

  const onListen = () => {
    const synth = window.speechSynthesis
    if (speaking) {
      synth.cancel()
      setSpeaking(false)
      return
    }
    synth.cancel()
    const u = new SpeechSynthesisUtterance(`${title}. ${exhibit.text[lang]}`)
    const code = lang === 'fr' ? 'fr-FR' : 'en-US'
    u.lang = code
    const voice = synth.getVoices().find((v) => v.lang === code)
    if (voice) u.voice = voice
    u.onend = u.onerror = () => setSpeaking(false)
    setSpeaking(true)
    synth.speak(u)
    reward(`listen:${exhibit.id}`, LISTEN_REWARD)
  }

  const onShare = async () => {
    const r = await shareOrCopy({ title, text: exhibit.text[lang].slice(0, 120), url: exhibitUrl(exhibit.id) })
    if (r === 'copied') announce(t.linkCopied)
    else if (r === 'failed') announce(t.linkFailed)
  }

  const clarity = score / 100
  const fadeStyle = fx
    ? {
        filter: `blur(${((1 - clarity) * 6).toFixed(1)}px) grayscale(${(1 - clarity).toFixed(2)})`,
        opacity: 0.5 + 0.5 * clarity,
      }
    : undefined

  const shownTitle = fx ? glitch(title, score, exhibit.id) : title
  const solved = !!done[`quiz:${exhibit.id}`]
  const room = ROOM_COLORS[exhibit.room]

  return (
    <motion.article
      ref={ref}
      id={`exhibit-${exhibit.id}`}
      tabIndex={-1}
      aria-labelledby={`title-${exhibit.id}`}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.5 }}
      className={`relative rounded-2xl border bg-white/[0.04] shadow-lg outline-none focus-visible:ring-4 focus-visible:ring-amber-200 ${
        detail ? 'p-5 sm:p-6' : 'p-5'
      } ${isFuture ? 'border-future/30' : 'border-past/30'} ${highlighted ? 'ring-4 ring-memory' : ''}`}
    >
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold tracking-wide uppercase">
        <span
          className={`rounded-full px-2.5 py-1 ${
            isFuture ? 'bg-future/15 text-future' : 'bg-past/15 text-past'
          }`}
        >
          {isFuture ? t.future : t.past}
        </span>
        <span
          className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-2.5 py-1 text-slate-200"
        >
          <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: room }} />
          {t.rooms[exhibit.room]}
        </span>
        <span className="font-display text-sm text-slate-100">{exhibit.year}</span>
      </div>

      <div
        style={fadeStyle}
        className="transition-[filter,opacity] duration-1000 motion-reduce:transition-none"
      >
        <div className={`flex items-start ${detail ? 'flex-col gap-3 sm:flex-row sm:gap-4' : 'gap-3'}`}>
          <span aria-hidden="true" className={`leading-none ${detail ? 'text-6xl' : 'text-4xl'}`}>
            {exhibit.icon}
          </span>
          <h3
            id={`title-${exhibit.id}`}
            aria-label={title}
            className={`leading-snug font-bold text-white ${detail ? 'text-2xl' : 'text-xl'}`}
          >
            <span aria-hidden="true">{shownTitle}</span>
          </h3>
        </div>
        <p
          className={`mt-3 leading-relaxed text-slate-200 ${detail ? 'text-base sm:text-lg' : ''} ${
            isFuture && !detail && !expanded ? 'line-clamp-3' : ''
          }`}
        >
          {exhibit.text[lang]}
        </p>
      </div>

      {exhibit.donated && (
        <p className="mt-3 text-sm font-medium text-memory">
          ✨ {exhibit.author ? t.donatedBy(exhibit.author) : t.donatedAnon}
        </p>
      )}
      {fresh && <CardSparkles />}

      {isFuture ? (
        <>
          {root && (
            <p className="mt-4 text-sm text-slate-300">
              {t.bornFrom}{' '}
              <button
                type="button"
                onClick={() => goToExhibit(root.id)}
                className="text-left font-medium text-past underline underline-offset-2 hover:text-white"
              >
                {root.icon} {root.title[lang]} ({root.year})
              </button>
            </p>
          )}

          <div className="mt-3 flex items-center gap-3 text-xs text-slate-300">
            <span>{t.memory}</span>
            <div
              role="progressbar"
              aria-label={`${t.memory} — ${title}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={score}
              className="h-2 flex-1 overflow-hidden rounded-full bg-white/10"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-memory to-future transition-[width] duration-700 motion-reduce:transition-none"
                style={{ width: `${score}%` }}
              />
            </div>
            <span className="w-9 text-right tabular-nums">{score}%</span>
          </div>
          <SharedMemoryLine id={exhibit.id} />

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              className={action}
              aria-expanded={detail ? undefined : expanded}
              onClick={onRead}
            >
              📖 {detail ? (readDone ? `✓ ${t.readDone}` : t.read) : expanded ? t.readLess : t.read}
            </button>
            <button
              type="button"
              className={action}
              onClick={onListen}
              disabled={!canSpeak}
              aria-pressed={speaking}
              title={canSpeak ? undefined : t.listenUnsupported}
            >
              🔊 {speaking ? t.stopListening : t.listen}
            </button>
            {!exhibit.donated && (
              <button
                type="button"
                className={action}
                onClick={() => setQuizOpen((v) => !v)}
                disabled={!root || solved}
                aria-expanded={solved ? undefined : quizOpen}
              >
                💭 {solved ? `✓ ${t.remembered}` : t.remember}
              </button>
            )}
            <button
              type="button"
              className={action}
              disabled={score >= 100 || chips < 3}
              title={chips < 3 ? t.chipsNeeded : undefined}
              onClick={() => {
                if (useMuseumStore.getState().spendChips(3)) {
                  restore(exhibit.id, 40)
                  announce(`${t.restored} ${title}`)
                }
              }}
            >
              🪙 {t.restoreChips}
            </button>
            <button type="button" className={action} onClick={onShare}>
              🔗 {t.copyLink}
            </button>
          </div>

          <AnimatePresence>
            {quizOpen && !solved && !exhibit.donated && (
              <Quiz exhibit={exhibit} onClose={() => setQuizOpen(false)} />
            )}
          </AnimatePresence>
        </>
      ) : (
        <>
          {children.length > 0 && (
            <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <h4 className="text-xs font-semibold tracking-wide text-memory uppercase">
                {t.madePossible}
              </h4>
              <ul className="mt-2 flex flex-col gap-1.5">
                {children.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => goToExhibit(c.id)}
                      className="text-left text-sm font-medium text-future underline underline-offset-2 hover:text-white"
                    >
                      {c.icon} {c.title[lang]} ({c.year})
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {exhibit.source && (
              <a
                href={exhibit.source}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium text-past underline underline-offset-2 hover:text-white"
              >
                {t.learnMore} ↗
              </a>
            )}
            <button type="button" className={action} onClick={onShare}>
              🔗 {t.copyLink}
            </button>
          </div>
        </>
      )}
    </motion.article>
  )
}
