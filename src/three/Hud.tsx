import { useEffect, useState } from 'react'
import { HelpButton, SettingsButton, SoundButton } from '../components/ActionButtons'
import { KeysRow } from '../components/Keys'
import { useT } from '../i18n'
import { useUiStore } from '../store/useUiStore'

/** Minimal HTML interface layered over the canvas. On phones it collapses into ⚙ (settings = menu). */
export function Hud() {
  const t = useT()
  const introDone = useUiStore((s) => s.introDone)
  const openId = useUiStore((s) => s.openId)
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
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setView('2d')}
              aria-label={t.view2d}
              className="rounded-full bg-past px-3 py-1.5 text-sm font-semibold text-night hover:bg-white"
            >
              <span className="md:hidden" aria-hidden="true">2D</span>
              <span className="hidden md:inline">{t.view2d}</span>
            </button>
            <SoundButton />
            <HelpButton />
            <SettingsButton />
          </div>
        </div>
      </div>

      <div className="pointer-events-auto flex justify-center py-1">
        <KeysRow />
      </div>

      <div className="flex-1" />
      <div className="pointer-events-auto flex justify-center pb-2">
      </div>

      {introDone && hint && !openId && (
        <p className="px-6 pb-1 text-center text-sm text-slate-200 [text-shadow:0_1px_6px_#000]">{t.hint3d}</p>
      )}

    </div>
  )
}
