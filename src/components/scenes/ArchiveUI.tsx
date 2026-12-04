import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useMotionOff } from '../../hooks/useMotionOff'
import { useT } from '../../i18n'
import { fragmentColor, contradicting, withName } from '../../lib/archive'
import { ARCHIVE_PUZZLE, FRAGMENTS, REVELATION } from '../../lib/narrative'
import { goScene } from '../../lib/scenes'
import { setHum } from '../../three/ambient'
import { cine } from '../../three/cine'
import { EchoGlyph } from '../echo/EchoGlyph'
import { useMuseumStore } from '../../store/useMuseumStore'
import { useUiStore } from '../../store/useUiStore'
import { Stage, stagePanel } from './Stage'

const REVEAL_FLY_MS = 3200
const LINE_MS = 2300

/**
 * Scene 5 — the Final Archive. The found fragments float around the room (3D) or sit as cards
 * (accessible view). One question; a wrong answer is never a failure: ÉCHO points to the
 * fragment that contradicts it. The right answer plays the reveal, line by line.
 */
export function ArchiveUI() {
  const t = useT()
  const off = useMotionOff()
  const view = useUiStore((s) => s.view)
  const reread = useUiStore((s) => s.archiveReread)
  const setReread = useUiStore((s) => s.setArchiveReread)
  const lang = useMuseumStore((s) => s.language)
  const found = useMuseumStore((s) => s.fragmentsFound)
  const playerName = useMuseumStore((s) => s.playerName)

  const [phase, setPhase] = useState<'ask' | 'reveal'>('ask')
  const [tried, setTried] = useState<string[]>([])
  const [feedback, setFeedback] = useState<{ echo: string; frag: string } | null>(null)
  const [shown, setShown] = useState(0)
  const heading = useRef<HTMLHeadingElement>(null)
  const revealHeading = useRef<HTMLHeadingElement>(null)
  const continueBtn = useRef<HTMLButtonElement>(null)

  const mine = FRAGMENTS.filter((f) => found.includes(f.id))
  const lines = [...REVELATION.lines.map((l) => l[lang]), withName(REVELATION.plaque, lang, playerName)]
  const finished = phase === 'reveal' && shown >= lines.length
  const reading = mine.find((f) => f.id === reread)

  // Enter the room
  useEffect(() => {
    cine.archiveT = 0
    cine.archiveGlow = ''
    setReread(null)
    setHum(true)
    heading.current?.focus()
    return () => {
      setHum(false)
      setReread(null)
      cine.archiveGlow = ''
    }
  }, [setReread])

  // The reveal: fragments fly together, then the lines appear one by one
  useEffect(() => {
    if (phase !== 'reveal') return
    revealHeading.current?.focus()
    cine.archiveGlow = ''
    setReread(null)
    const fly = off ? 600 : REVEAL_FLY_MS
    const t0 = performance.now()
    let raf = 0
    const tick = (now: number) => {
      cine.archiveT = Math.min(1, (now - t0) / fly)
      if (cine.archiveT < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    const first = window.setTimeout(() => setShown(1), off ? 300 : 1400)
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(first)
    }
  }, [phase, off, setReread])

  useEffect(() => {
    if (phase !== 'reveal' || shown === 0 || shown >= lines.length) return
    const id = window.setTimeout(() => setShown((n) => n + 1), off ? 900 : LINE_MS)
    return () => window.clearTimeout(id)
  }, [phase, shown, lines.length, off])

  useEffect(() => {
    if (finished) continueBtn.current?.focus()
  }, [finished])

  const pick = (id: string) => {
    const a = ARCHIVE_PUZZLE.answers.find((x) => x.id === id)
    if (!a) return
    if (a.correct) {
      setFeedback(null)
      setPhase('reveal')
      return
    }
    setTried((v) => (v.includes(id) ? v : [...v, id]))
    const frag = contradicting(a, found)
    cine.archiveGlow = frag ?? ''
    setFeedback({ echo: a.echo[lang], frag: frag ?? '' })
  }

  const showAll = () => {
    cine.archiveT = 1
    setShown(lines.length)
  }

  const feedbackFrag = feedback ? mine.find((f) => f.id === feedback.frag) : undefined
  const card2d = view === '2d'
  const fade = off ? { duration: 0.2 } : { duration: 0.9 }

  return (
    <Stage bottom>
      <div className={`${stagePanel} max-w-2xl bg-night/80 text-left`}>
        <h1
          ref={heading}
          tabIndex={-1}
          className="font-display text-center text-xl font-bold text-memory outline-none sm:text-2xl"
        >
          {t.archiveTitle}
        </h1>

        <AnimatePresence mode="wait">
          {phase === 'ask' ? (
            <motion.div key="ask" exit={off ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: -12 }} transition={fade}>
              <p className="mt-2 text-center text-sm text-slate-200 sm:text-base">{t.archiveIntro}</p>

              <h2 className="mt-4 text-xs font-semibold tracking-widest text-future uppercase">{t.archiveFragments}</h2>
              <ul className={`mt-2 grid gap-2 ${card2d ? 'sm:grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'}`}>
                {mine.map((f) => {
                  const active = reread === f.id
                  return (
                    <li key={f.id}>
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => setReread(active ? null : f.id)}
                        style={{ borderColor: fragmentColor(f.id), boxShadow: `0 0 14px ${fragmentColor(f.id)}${active ? '99' : '33'}` }}
                        className="h-full w-full rounded-xl border bg-white/[0.05] px-3 py-2 text-left text-sm text-white hover:bg-white/10 focus-visible:ring-4 focus-visible:ring-amber-200 focus-visible:outline-none aria-pressed:bg-white/15"
                      >
                        <span className="font-semibold">✦ {f.title[lang]}</span>
                        {card2d && <span className="mt-1 line-clamp-2 block text-xs text-slate-300">{f.text[lang]}</span>}
                      </button>
                    </li>
                  )
                })}
              </ul>
              <div aria-live="polite" className="mt-2">
                {reading && (
                  <blockquote
                    style={{ borderColor: fragmentColor(reading.id) }}
                    className="rounded-xl border-l-4 bg-white/[0.05] p-3 text-sm text-slate-100"
                  >
                    <p className="sr-only">{t.archiveRereading} : {reading.title[lang]}</p>
                    <p>{reading.text[lang]}</p>
                    <p className="mt-1 text-xs text-slate-300">{reading.simpleExplanation[lang]}</p>
                  </blockquote>
                )}
              </div>

              <h2 id="archive-question" className="font-display mt-5 text-center text-xl font-bold text-white sm:text-2xl">
                {ARCHIVE_PUZZLE.question[lang]}
              </h2>
              <ul aria-label={t.archiveAnswers} className="mt-3 flex flex-col gap-2">
                {ARCHIVE_PUZZLE.answers.map((a) => {
                  const was = tried.includes(a.id)
                  return (
                    <li key={a.id}>
                      <button
                        type="button"
                        onClick={() => pick(a.id)}
                        className={`w-full rounded-xl border px-4 py-3 text-left text-sm font-medium focus-visible:ring-4 focus-visible:ring-amber-200 focus-visible:outline-none sm:text-base ${
                          was ? 'border-white/20 bg-white/[0.03] text-slate-300' : 'border-white/40 bg-white/[0.07] text-white hover:bg-white/15'
                        }`}
                      >
                        {a.text[lang]}
                        {was && <span className="ml-2 text-xs text-slate-400">({t.archiveTried})</span>}
                      </button>
                    </li>
                  )
                })}
              </ul>

              <div role="status" className="mt-3 min-h-6">
                {feedback && (
                  <div className="flex items-start gap-3 rounded-xl border border-future/40 bg-future/10 p-3">
                    <EchoGlyph size={36} still={off} />
                    <div className="min-w-0 flex-1 text-sm text-slate-100">
                      <p className="font-semibold text-future">{t.archiveEchoName}</p>
                      <p>{feedback.echo}</p>
                      {feedbackFrag && (
                        <>
                          <p className="mt-1">{t.archivePointTo(feedbackFrag.title[lang])}</p>
                          <button
                            type="button"
                            onClick={() => setReread(feedbackFrag.id)}
                            className="mt-2 rounded-full border border-white/40 px-4 py-1 text-sm font-semibold text-white hover:bg-white/10"
                          >
                            {t.archiveRereadBtn(feedbackFrag.title[lang])}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          ) : (
            <motion.div key="reveal" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fade}>
              <h2 ref={revealHeading} tabIndex={-1} className="mt-3 text-center text-xs font-semibold tracking-widest text-future uppercase outline-none">
                {shown === 0 ? t.archiveRevealing : t.archiveRevelation}
              </h2>
              <div aria-live="polite" aria-atomic="false" className="mt-3 flex flex-col gap-3 text-center">
                {lines.slice(0, shown).map((line, i) => {
                  const plaque = i === lines.length - 1
                  return (
                    <motion.p
                      key={i}
                      initial={off ? { opacity: 0 } : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: off ? 0.25 : 0.8 }}
                      aria-label={plaque ? `${t.archivePlaqueLabel} : ${line}` : undefined}
                      className={
                        plaque
                          ? 'font-display mx-auto rounded-lg border border-amber-200/60 bg-amber-100/10 px-5 py-2 text-lg font-bold tracking-wide text-amber-100'
                          : 'text-base leading-relaxed text-white sm:text-lg'
                      }
                    >
                      {line}
                    </motion.p>
                  )
                })}
              </div>
              {finished && (
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: off ? 0.2 : 0.8 }} className="mt-3 text-center text-sm text-future italic">
                  {REVELATION.echo[lang]}
                </motion.p>
              )}
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {!finished && shown > 0 && (
                  <button type="button" onClick={showAll} className="rounded-full border border-white/40 px-5 py-2 font-semibold text-white hover:bg-white/10">
                    {t.archiveShowAll}
                  </button>
                )}
                {finished && (
                  <button
                    ref={continueBtn}
                    type="button"
                    onClick={() => goScene('outro', 'light')}
                    className="rounded-full bg-past px-6 py-2 font-semibold text-night hover:bg-white focus-visible:ring-4 focus-visible:ring-amber-200 focus-visible:outline-none"
                  >
                    {t.archiveContinue} →
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Stage>
  )
}
