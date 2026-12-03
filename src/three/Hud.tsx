import { useEffect, useState } from 'react'
import { MemoryMeter } from '../components/MemoryMeter'
import { RoomFilters } from '../components/RoomFilters'
import { Toggle } from '../components/Header'
import { useT } from '../i18n'
import { useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'
import type { Lang } from '../types'
import { setAmbient } from './ambient'
import type { Placed } from './layout'
import { Minimap } from './Minimap'
import { skipIntro } from './nav'

/** Minimal HTML interface layered over the canvas. */
export function Hud({ placed }: { placed: Placed[] }) {
  const t = useT()
  const { language, setLanguage, readableMode, setReadableMode } = useMuseumStore()
  const introDone = useUiStore((s) => s.introDone)
  const openId = useUiStore((s) => s.openId)
  const sound = useUiStore((s) => s.sound)
  const setSound = useUiStore((s) => s.setSound)
  const setView = useUiStore((s) => s.setView)

  const [hint, setHint] = useState(true)
  useEffect(() => {
    if (!introDone) return
    const id = window.setTimeout(() => setHint(false), 9000)
    return () => window.clearTimeout(id)
  }, [introDone])

  const toggleSound = () => {
    setSound(!sound)
    setAmbient(!sound)
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col">
      <div className="pointer-events-auto bg-gradient-to-b from-night/90 to-transparent px-3 pt-3 pb-2 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-base font-bold text-white sm:text-xl">{t.title}</h1>
          <div className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label={t.language} className="flex gap-2">
              {(['fr', 'en'] as Lang[]).map((l) => (
                <Toggle key={l} pressed={language === l} onClick={() => setLanguage(l)}>
                  <span lang={l}>{l.toUpperCase()}</span>
                </Toggle>
              ))}
            </div>
            <Toggle pressed={readableMode} onClick={() => setReadableMode(!readableMode)}>
              {t.readableMode}
            </Toggle>
            <Toggle pressed={sound} onClick={toggleSound}>
              {sound ? '🔊' : '🔇'} {t.sound}
            </Toggle>
            <button
              type="button"
              onClick={() => setView('2d')}
              className="rounded-full bg-past px-4 py-1.5 text-sm font-semibold text-night hover:bg-white"
            >
              {t.view2d}
            </button>
          </div>
        </div>
      </div>

      <div className="pointer-events-auto">
        <MemoryMeter compact />
      </div>
      <div className="pointer-events-auto">
        <RoomFilters compact />
      </div>

      <div className="flex-1" />

      {!introDone ? (
        <div className="pointer-events-auto flex justify-center pb-8">
          <button
            type="button"
            onClick={skipIntro}
            className="rounded-full border border-white/50 bg-night/70 px-6 py-2 font-semibold text-white backdrop-blur hover:bg-white/15"
          >
            {t.skipIntro} ⏭
          </button>
        </div>
      ) : (
        hint &&
        !openId && (
          <p className="px-6 pb-1 text-center text-sm text-slate-200 [text-shadow:0_1px_6px_#000]">
            {t.hint3d}
          </p>
        )
      )}

      {introDone && !openId && <Minimap placed={placed} />}
    </div>
  )
}
