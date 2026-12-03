import { useEffect, useState } from 'react'
import { MemoryMeter } from '../components/MemoryMeter'
import { RoomFilters } from '../components/RoomFilters'
import { DonateButton, HelpButton, SettingsButton, TourButton } from '../components/ActionButtons'
import { Toggle } from '../components/Header'
import { SearchBox } from '../components/SearchBox'
import { useT } from '../i18n'
import { useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'
import type { Lang } from '../types'
import type { Placed } from './layout'
import { Minimap } from './Minimap'
import { skipIntro } from './nav'

/** Minimal HTML interface layered over the canvas. On phones it collapses into ⚙ (settings = menu). */
export function Hud({ placed }: { placed: Placed[] }) {
  const t = useT()
  const { language, setLanguage } = useMuseumStore()
  const introDone = useUiStore((s) => s.introDone)
  const openId = useUiStore((s) => s.openId)
  const touring = useUiStore((s) => s.tourActive)
  const setView = useUiStore((s) => s.setView)

  const [hint, setHint] = useState(true)
  useEffect(() => {
    if (!introDone) return
    const id = window.setTimeout(() => setHint(false), 9000)
    return () => window.clearTimeout(id)
  }, [introDone])

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col">
      <div className="pointer-events-auto bg-gradient-to-b from-night/90 to-transparent px-3 pt-3 pb-2 sm:px-5">
        <div className="flex items-center gap-2">
          <h1 className="min-w-0 flex-1 truncate text-sm font-bold text-white sm:text-base md:flex-none lg:text-lg">
            {t.title}
          </h1>
          <div className="hidden min-w-0 flex-1 md:block md:max-w-sm md:mx-auto">
            {introDone && <SearchBox />}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <div role="group" aria-label={t.language} className="hidden gap-2 sm:flex">
              {(['fr', 'en'] as Lang[]).map((l) => (
                <Toggle key={l} pressed={language === l} onClick={() => setLanguage(l)}>
                  <span lang={l}>{l.toUpperCase()}</span>
                </Toggle>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setView('2d')}
              aria-label={t.view2d}
              className="rounded-full bg-past px-3 py-1.5 text-sm font-semibold text-night hover:bg-white"
            >
              <span className="md:hidden" aria-hidden="true">2D</span>
              <span className="hidden md:inline">{t.view2d}</span>
            </button>
            <HelpButton />
            <SettingsButton />
          </div>
        </div>
      </div>

      <div className="pointer-events-auto">
        <MemoryMeter compact />
      </div>
      <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-x-2 pr-3 sm:pr-5">
        <div className="min-w-0 max-w-full">
          <RoomFilters compact />
        </div>
        {introDone && (
          <div className="hidden gap-2 pb-1 md:flex">
            <TourButton />
            <DonateButton />
          </div>
        )}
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
        !openId &&
        !touring && (
          <p className="px-6 pb-1 text-center text-sm text-slate-200 [text-shadow:0_1px_6px_#000]">
            {t.hint3d}
          </p>
        )
      )}

      {introDone && !openId && !touring && <Minimap placed={placed} />}
    </div>
  )
}
