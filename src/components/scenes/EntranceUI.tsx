import { useEffect, useRef, useState } from 'react'
import { useT } from '../../i18n'
import { calmMotion, goScene, resetAll } from '../../lib/scenes'
import { archiveOpenFor } from '../../lib/storyRules'
import { playSweep } from '../../three/ambient'
import { cine } from '../../three/cine'
import { useMuseumStore } from '../../store/useMuseumStore'
import { useUiStore } from '../../store/useUiStore'
import { EchoGlyph } from '../echo/EchoGlyph'
import { Stage, stagePanel } from './Stage'

/** Scene 1 — the landing page: the story in one line, "Enter", and "Continue" if there is progress. */
export function EntranceUI() {
  const t = useT()
  const view = useUiStore((s) => s.view)
  const saved = useMuseumStore((s) => s.scene)
  const hasProgress = useMuseumStore(
    (s) => s.scene !== 'entrance' || s.introSeen || s.fragmentsFound.length > 0,
  )
  const [opening, setOpening] = useState(false)
  const [name, setName] = useState('') // always empty by default: empty means "Voyageur / Traveller"
  const [confirm, setConfirm] = useState(false)
  const enterBtn = useRef<HTMLButtonElement>(null)
  const resumeBtn = useRef<HTMLButtonElement>(null)

  // one clear action: "Continue the visit" when there is a saved visit, otherwise "Enter"
  useEffect(() => (hasProgress ? resumeBtn.current : enterBtn.current)?.focus(), []) // eslint-disable-line react-hooks/exhaustive-deps

  const enter = () => {
    setOpening(true)
    useMuseumStore.getState().setPlayerName(name)
    useUiStore.getState().announce(t.doorsOpening, true)
    if (view === '3d' && !calmMotion()) {
      // the doors push open in the 3D scene, which then moves on to the stairs
      useMuseumStore.getState().setScene('entrance')
      useUiStore.setState({ landed: true })
      cine.doorsOpening = true
      playSweep(true, 2.4)
      // safety net: if the 3D doors cannot finish (hidden tab, 3D lost…), go down the stairs anyway
      window.setTimeout(() => {
        if (useMuseumStore.getState().scene === 'entrance') goScene('stairs', 'light')
      }, 5000)
    } else {
      useMuseumStore.getState().setScene('entrance')
      goScene('stairs', 'light')
    }
  }
  // back to where the visitor was (the Archive only if its door is still open)
  const resume = () => {
    const found = useMuseumStore.getState().fragmentsFound
    goScene(saved === 'entrance' || saved === 'stairs' ? 'lobby' : saved === 'archive' && !archiveOpenFor(found) ? 'hall' : saved)
  }

  const enterEl = (
    <button
      ref={enterBtn}
      type="button"
      disabled={opening}
      onClick={enter}
      className={
        hasProgress
          ? 'rounded-full border border-white/40 px-5 py-2 font-semibold text-white hover:bg-white/10 disabled:opacity-60'
          : 'w-full max-w-xs rounded-full bg-memory px-8 py-3 text-lg font-bold text-night shadow-[0_0_30px_rgba(196,181,253,0.5)] hover:bg-white disabled:opacity-60'
      }
          >
      {t.enter} →
          </button>
  )

  return (
    <Stage bottom>
      <div className={`${stagePanel} max-w-xl`}>
        <h1 className="font-display sr-only leading-tight font-bold text-white sm:not-sr-only sm:text-4xl">{t.title}</h1>
        <div className="mt-3 text-base leading-relaxed text-slate-100 sm:text-lg">
          {t.introLines.map((l) => (
            <p key={l}>{l}</p>
          ))}
        </div>
        <form
          className="mt-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (!opening) enter()
          }}
        >
          <label htmlFor="player-name" className="block text-sm font-semibold text-white">
            {t.namePrompt} <span className="font-normal text-slate-300">{t.nameOptional}</span>
          </label>
          <input
            id="player-name"
            type="text"
            value={name}
            maxLength={24}
            autoComplete="off"
            name="visitor-nickname"
            placeholder={t.namePlaceholder}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full max-w-xs rounded-lg border border-white/30 bg-ink px-3 py-2 text-center text-white placeholder:text-slate-400"
          />
        </form>
        <p className="mt-3 flex items-center justify-center gap-2 text-sm text-slate-200">
          <EchoGlyph size={28} still />
          <span>
            {t.echo.entranceLine}{' '}
            <a
              href="/echo"
              onClick={(e) => {
                e.preventDefault()
                useUiStore.setState({ howOpen: true })
              }}
              className="underline hover:text-white"
            >
              {t.echo.how}
            </a>
          </span>
        </p>
        <p aria-live="polite" className="mt-2 min-h-5 text-sm text-memory">{opening ? t.doorsOpening : ''}</p>

        <div className="mt-5 flex flex-col items-center gap-3">
          {!hasProgress && enterEl}
          {hasProgress && !opening && (
            <div className="flex w-full flex-col items-center gap-2">
              <button
                ref={resumeBtn}
                type="button"
                onClick={resume}
                className="w-full max-w-xs rounded-full bg-memory px-8 py-3 text-lg font-bold text-night shadow-[0_0_30px_rgba(196,181,253,0.5)] hover:bg-white"
              >
                {t.continueVisit} →
              </button>
            </div>
          )}
          {hasProgress && enterEl}
          {hasProgress && !opening && (
            <div className="flex w-full flex-col items-center gap-2">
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
                    <button type="button" onClick={() => { setName(''); resetAll() }} className="rounded-full bg-red-300 px-4 py-1.5 text-sm font-semibold text-night hover:bg-white">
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
