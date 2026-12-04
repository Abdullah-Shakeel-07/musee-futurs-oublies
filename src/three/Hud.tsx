import { useEffect, useState } from 'react'
import { Hotbar } from '../components/Hotbar'
import { ExitButton, HelpButton, JournalButton, SettingsButton } from '../components/ActionButtons'
import { ObjectiveLine } from '../components/ObjectiveLine'
import { useT } from '../i18n'
import { useUiStore } from '../store/useUiStore'
import type { Placed } from './layout'
import { Minimap } from './Minimap'

/** Minimal HTML interface layered over the canvas. On phones it collapses into ⚙ (settings = menu). */
export function Hud({ placed }: { placed: Placed[] }) {
  const t = useT()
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
      {/* One slim bar: the rest (search, language, sound, tour, map…) lives in the menu */}
      <div className="pointer-events-auto bg-gradient-to-b from-night/90 to-transparent px-3 pt-3 pb-2 sm:px-5">
        <div className="flex items-center gap-2">
          <h1 className="font-pixel min-w-0 flex-1 truncate text-[10px] text-white sm:text-xs">{t.title}</h1>
          <div className="flex shrink-0 items-center gap-2">
            <JournalButton slim />
            <button
              type="button"
              onClick={() => setView('2d')}
              aria-label={t.view2d}
              title={t.view2d}
              className="rounded-full bg-past px-3 py-1.5 text-sm font-semibold text-night hover:bg-white"
            >
              2D
            </button>
            <HelpButton />
            <SettingsButton />
          </div>
        </div>
      </div>

      {/* The goal at a glance: memory slots + the one thing to do now */}
      <div className="pointer-events-none flex flex-wrap items-center justify-center gap-2 px-3 pb-1">
        <Hotbar />
        <ObjectiveLine compact className="pointer-events-auto" />
      </div>

      <div className="flex-1" />
      <div className="pointer-events-auto flex justify-center pb-2">
        <ExitButton />
      </div>

      {introDone && hint && !openId && !touring && (
        <p className="px-6 pb-1 text-center text-sm text-slate-200 [text-shadow:0_1px_6px_#000]">{t.hint3d}</p>
      )}

      {introDone && !openId && !touring && <Minimap placed={placed} />}
    </div>
  )
}
