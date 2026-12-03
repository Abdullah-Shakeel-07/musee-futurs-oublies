import { useEffect, useRef, useState } from 'react'
import { useT } from '../../i18n'
import { calmMotion, goScene, resetAll } from '../../lib/scenes'
import { playSweep } from '../../three/ambient'
import { cine } from '../../three/cine'
import { useMuseumStore } from '../../store/useMuseumStore'
import { useUiStore } from '../../store/useUiStore'
import { Stage, stagePanel } from './Stage'

/** Scene 1 — the landing page: the story in one line, "Enter", and "Continue" if there is progress. */
export function EntranceUI() {
  const t = useT()
  const view = useUiStore((s) => s.view)
  const saved = useMuseumStore((s) => s.scene)
  const hasProgress = useMuseumStore(
    (s) => s.scene !== 'entrance' || s.introSeen || Object.keys(s.missions).length > 0,
  )
  const [opening, setOpening] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const enterBtn = useRef<HTMLButtonElement>(null)

  useEffect(() => enterBtn.current?.focus(), [])

  const enter = () => {
    setOpening(true)
    useUiStore.getState().announce(t.doorsOpening, true)
    if (view === '3d' && !calmMotion()) {
      // the doors push open in the 3D scene, which then moves on to the stairs
      useMuseumStore.getState().setScene('entrance')
      useUiStore.setState({ landed: true })
      cine.doorsOpening = true
      playSweep(true, 2.4)
    } else {
      useMuseumStore.getState().setScene('entrance')
      goScene('stairs', 'light')
    }
  }
  const resume = () => goScene(saved === 'outro' ? 'hall' : saved === 'entrance' || saved === 'stairs' ? 'lobby' : saved)

  return (
    <Stage bottom>
      <div className={`${stagePanel} max-w-xl`}>
        <h1 className="font-display text-2xl leading-tight font-bold text-white sm:text-4xl">{t.title}</h1>
        <p className="mt-3 text-base leading-relaxed text-slate-100 sm:text-lg">{t.storyIntro}</p>
        <p className="mt-2 text-sm text-memory">{opening ? t.doorsOpening : t.tagline}</p>

        <div className="mt-5 flex flex-col items-center gap-3">
          <button
            ref={enterBtn}
            type="button"
            disabled={opening}
            onClick={enter}
            className="w-full max-w-xs rounded-full bg-memory px-8 py-3 text-lg font-bold text-night shadow-[0_0_30px_rgba(196,181,253,0.5)] hover:bg-white disabled:opacity-60"
          >
            {t.enter} →
          </button>
          {hasProgress && !opening && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={resume}
                className="rounded-full border border-white/40 px-5 py-2 font-semibold text-white hover:bg-white/10"
              >
                {t.continueVisit}
              </button>
              {!confirm ? (
                <button
                  type="button"
                  onClick={() => setConfirm(true)}
                  className="rounded-full px-4 py-2 text-sm text-slate-300 underline hover:text-white"
                >
                  ↺ {t.startOver}
                </button>
              ) : (
                <div role="alertdialog" aria-label={t.startOver} className="w-full rounded-xl border border-red-400/60 bg-red-950/50 p-3 text-left">
                  <p className="text-sm text-red-100">{t.resetAsk}</p>
                  <div className="mt-2 flex gap-2">
                    <button type="button" onClick={resetAll} className="rounded-full bg-red-300 px-4 py-1.5 text-sm font-semibold text-night hover:bg-white">
                      {t.resetYes}
                    </button>
                    <button type="button" autoFocus onClick={() => setConfirm(false)} className="rounded-full border border-white/30 px-4 py-1.5 text-sm text-white hover:bg-white/10">
                      {t.resetNo}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Stage>
  )
}
