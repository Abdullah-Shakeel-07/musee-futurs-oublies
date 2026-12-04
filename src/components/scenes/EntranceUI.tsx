import { useEffect, useRef, useState } from 'react'
import { Typewriter } from '../Typewriter'
import { UI, WAKE } from '../../data/story'
import { useT } from '../../i18n'
import { calmMotion, goScene, resetAll } from '../../lib/scenes'
import { playSweep } from '../../three/ambient'
import { startJourney } from '../../three/cine'
import { useMuseumStore } from '../../store/useMuseumStore'
import { useUiStore } from '../../store/useUiStore'
import { Stage } from './Stage'

/** Scene 1 — waking up. One sentence, one way forward. */
export function EntranceUI() {
  const t = useT()
  const lang = useMuseumStore((s) => s.language)
  const view = useUiStore((s) => s.view)
  const saved = useMuseumStore((s) => s.scene)
  const hasProgress = useMuseumStore(
    (s) => s.scene !== 'entrance' || s.introSeen || Object.keys(s.missions).length > 0,
  )
  const [opening, setOpening] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const go = useRef<HTMLButtonElement>(null)

  useEffect(() => go.current?.focus(), [])

  const descend = () => {
    setOpening(true)
    useUiStore.getState().announce(t.doorsOpening, true)
    if (view === '3d' && !calmMotion()) {
      // one continuous camera path: doors, stairs, lobby (see ArrivalWorld)
      useMuseumStore.getState().setScene('entrance')
      useUiStore.setState({ landed: true })
      startJourney()
      playSweep(true, 2.4)
    } else {
      useMuseumStore.getState().setScene('entrance')
      goScene('stairs', 'light')
    }
  }
  const resume = () => goScene(saved === 'entrance' || saved === 'stairs' ? 'lobby' : saved === 'outro' ? 'hall' : saved)

  return (
    <Stage bottom>
      <div className={`pointer-events-auto flex w-full max-w-xl flex-col items-center gap-6 pb-6 text-center transition-opacity duration-700 sm:pb-10 ${opening ? 'pointer-events-none opacity-0' : ''}`}>
        <h1 className="font-display text-2xl leading-snug text-white [text-shadow:0_2px_18px_#000] sm:text-3xl">
          <Typewriter text={WAKE[lang]} speed={45} />
        </h1>
        <button
          ref={go}
          type="button"
          disabled={opening}
          onClick={descend}
          className="rounded-full bg-memory px-10 py-3 text-lg font-bold text-night shadow-[0_0_30px_rgba(196,181,253,0.5)] hover:bg-white disabled:opacity-60"
        >
          {UI.descend[lang]} ↓
        </button>
        {hasProgress && !opening && (
          <div className="flex flex-wrap items-center justify-center gap-3 text-sm">
            <button type="button" onClick={resume} className="text-slate-200 underline hover:text-white">
              {t.continueVisit}
            </button>
            {!confirm ? (
              <button type="button" onClick={() => setConfirm(true)} className="text-slate-400 underline hover:text-white">
                ↺ {t.startOver}
              </button>
            ) : (
              <span role="alertdialog" aria-label={t.startOver} className="flex items-center gap-2 rounded-full border border-red-400/60 bg-red-950/60 px-3 py-1">
                <span className="text-red-100">{t.resetAsk}</span>
                <button type="button" onClick={resetAll} className="rounded-full bg-red-300 px-3 py-0.5 font-semibold text-night">
                  {t.resetYes}
                </button>
                <button type="button" autoFocus onClick={() => setConfirm(false)} className="rounded-full border border-white/30 px-3 py-0.5 text-white">
                  {t.resetNo}
                </button>
              </span>
            )}
          </div>
        )}
      </div>
    </Stage>
  )
}
