import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { getExhibit } from '../data/exhibits'
import { glitch } from '../lib/glitch'
import { goToExhibit } from '../lib/navigate'
import { useT } from '../i18n'
import { INITIAL_MEMORY, useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'
import type { Exhibit } from '../types'
import { Quiz } from './Quiz'

const READ_REWARD = 15
const LISTEN_REWARD = 25

const action =
  'inline-flex items-center gap-1.5 rounded-full border border-white/25 px-3.5 py-1.5 text-sm font-medium text-slate-100 transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50'

export function ExhibitCard({ exhibit }: { exhibit: Exhibit }) {
  const t = useT()
  const lang = useMuseumStore((s) => s.language)
  const readable = useMuseumStore((s) => s.readableMode)
  const score = useMuseumStore((s) => s.memory[exhibit.id] ?? INITIAL_MEMORY)
  const done = useMuseumStore((s) => s.done)
  const markDone = useMuseumStore((s) => s.markDone)
  const restore = useMuseumStore((s) => s.restore)
  const announce = useUiStore((s) => s.announce)
  const highlighted = useUiStore((s) => s.highlightId === exhibit.id)

  const isFuture = exhibit.era === 'future'
  const fx = isFuture && !readable // fading + glitch effects
  const title = exhibit.title[lang]
  const root = exhibit.roots ? getExhibit(exhibit.roots) : undefined

  const [expanded, setExpanded] = useState(false)
  const [quizOpen, setQuizOpen] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

  // Stop speaking if the card goes away
  useEffect(() => () => {
    if (canSpeak) window.speechSynthesis.cancel()
  }, [canSpeak])

  const reward = (key: string, amount: number) => {
    if (done[key]) return
    markDone(key)
    restore(exhibit.id, amount)
    announce(`${t.gained(amount)} — ${title}`)
  }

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

  const clarity = score / 100
  const fadeStyle = fx
    ? {
        filter: `blur(${((1 - clarity) * 6).toFixed(1)}px) grayscale(${(1 - clarity).toFixed(2)})`,
        opacity: 0.5 + 0.5 * clarity,
      }
    : undefined

  const shownTitle = fx ? glitch(title, score, exhibit.id) : title
  const solved = !!done[`quiz:${exhibit.id}`]

  return (
    <motion.article
      id={`exhibit-${exhibit.id}`}
      tabIndex={-1}
      aria-labelledby={`title-${exhibit.id}`}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.5 }}
      className={`rounded-2xl border bg-white/[0.04] p-5 shadow-lg outline-none focus-visible:ring-4 focus-visible:ring-amber-200 ${
        isFuture ? 'border-future/30' : 'border-past/30'
      } ${highlighted ? 'ring-4 ring-memory' : ''}`}
    >
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold tracking-wide uppercase">
        <span
          className={`rounded-full px-2.5 py-1 ${
            isFuture ? 'bg-future/15 text-future' : 'bg-past/15 text-past'
          }`}
        >
          {isFuture ? t.future : t.past}
        </span>
        <span className="text-slate-300">{exhibit.year}</span>
        <span className="text-slate-400">· {t.rooms[exhibit.room]}</span>
      </div>

      <div
        style={fadeStyle}
        className="transition-[filter,opacity] duration-1000 motion-reduce:transition-none"
      >
        <div className="flex items-start gap-3">
          <span aria-hidden="true" className="text-4xl leading-none">
            {exhibit.icon}
          </span>
          <h3
            id={`title-${exhibit.id}`}
            aria-label={title}
            className="text-xl leading-snug font-bold text-white"
          >
            <span aria-hidden="true">{shownTitle}</span>
          </h3>
        </div>
        <p
          className={`mt-3 leading-relaxed text-slate-200 ${
            isFuture && !expanded ? 'line-clamp-3' : ''
          }`}
        >
          {exhibit.text[lang]}
        </p>
      </div>

      {exhibit.author && <p className="mt-2 text-sm text-slate-400">— {exhibit.author}</p>}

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

          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className={action} aria-expanded={expanded} onClick={onRead}>
              📖 {expanded ? t.readLess : t.read}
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
            <button
              type="button"
              className={action}
              onClick={() => setQuizOpen((v) => !v)}
              disabled={!root || solved}
              aria-expanded={solved ? undefined : quizOpen}
            >
              💭 {solved ? `✓ ${t.remembered}` : t.remember}
            </button>
          </div>

          <AnimatePresence>
            {quizOpen && !solved && <Quiz exhibit={exhibit} onClose={() => setQuizOpen(false)} />}
          </AnimatePresence>
        </>
      ) : (
        exhibit.source && (
          <a
            href={exhibit.source}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-block text-sm font-medium text-past underline underline-offset-2 hover:text-white"
          >
            {t.learnMore} ↗
          </a>
        )
      )}
    </motion.article>
  )
}
