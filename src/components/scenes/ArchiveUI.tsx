import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { REVEAL, SAFEGUARDS, SAFEGUARD_PROMPT, UI } from '../../data/story'
import { Typewriter } from '../Typewriter'
import { goScene } from '../../lib/scenes'
import { cine } from '../../three/cine'
import { useMuseumStore } from '../../store/useMuseumStore'
import { useUiStore } from '../../store/useUiStore'
import { Stage } from './Stage'

type Phase = 'lock' | 'reveal' | 'choose'

const primary =
  'rounded-full bg-memory px-8 py-2.5 font-bold text-night shadow-[0_0_30px_rgba(196,181,253,0.4)] hover:bg-white'

/** Scene 5 — the final archive: the last lock, the reveal in short beats, then what you carry back. */
export function ArchiveUI() {
  const lang = useMuseumStore((s) => s.language)
  const [phase, setPhase] = useState<Phase>('lock')
  const [beat, setBeat] = useState(0)
  const [typed, setTyped] = useState(false)
  const [skip, setSkip] = useState(0)
  const main = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    cine.outroT = 1 // a calm sky behind the text
  }, [])
  useEffect(() => main.current?.focus(), [phase, beat])

  const text = phase === 'reveal' ? REVEAL[beat][lang] : null
  useEffect(() => {
    if (text) useUiStore.getState().announce(text, true)
  }, [text])

  // Continue finishes the line first, then moves on
  const advance = () => {
    if (!typed) return setSkip((n) => n + 1)
    setTyped(false)
    if (beat < REVEAL.length - 1) setBeat(beat + 1)
    else setPhase('choose')
  }
  const choose = (id: string) => {
    useMuseumStore.getState().setSafeguard(id)
    goScene('outro', 'light')
  }

  return (
    <Stage>
      <div className="pointer-events-auto flex w-full max-w-2xl flex-col items-center gap-8 text-center">
        <AnimatePresence mode="wait" initial={false}>
          {phase === 'lock' && (
            <motion.div key="lock" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-5">
              <h1 className="font-display text-2xl text-white sm:text-3xl">{UI.lockTitle[lang]}</h1>
              <p className="text-lg text-slate-100">{UI.lockText[lang]}</p>
              {/* TODO-CHALLENGE: Cyber Escape — three short locks mount here; call setPhase('reveal') when solved */}
              <div data-slot="cyber-escape" className="rounded-2xl border border-dashed border-white/25 px-5 py-4 text-sm text-slate-300">
                {UI.lockPlaceholder[lang]}
              </div>
              <button ref={main} type="button" className={primary} onClick={() => setPhase('reveal')}>
                {UI.open[lang]} →
              </button>
            </motion.div>
          )}
          {phase === 'reveal' && (
            <motion.div key="reveal" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex min-h-56 flex-col items-center justify-between gap-8">
              <p className="font-display text-2xl leading-snug text-white [text-shadow:0_2px_18px_#000] sm:text-3xl">
                <Typewriter key={beat} text={REVEAL[beat][lang]} speed={30} skip={skip} silent onDone={() => setTyped(true)} />
              </p>
              <button ref={main} type="button" className={primary} onClick={advance}>
                {UI.next[lang]} →
              </button>
            </motion.div>
          )}
          {phase === 'choose' && (
            <motion.div key="choose" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-5">
              <h1 className="font-display text-2xl text-white sm:text-3xl">{SAFEGUARD_PROMPT[lang]}</h1>
              <ul className="flex w-full flex-col gap-3">
                {SAFEGUARDS.map((s, i) => (
                  <li key={s.id}>
                    <button
                      ref={i === 0 ? main : undefined}
                      type="button"
                      onClick={() => choose(s.id)}
                      className="w-full rounded-2xl border border-memory/50 bg-night/80 px-5 py-3 text-lg text-white hover:bg-memory hover:text-night"
                    >
                      {s.text[lang]}
                    </button>
                  </li>
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Stage>
  )
}
