import type { ReactNode } from 'react'
import { useT } from '../../i18n'
import { webglAvailable } from '../../lib/webgl'
import { useUiStore } from '../../store/useUiStore'
import { SettingsButton, SoundButton } from '../ActionButtons'

/** Top bar of every story scene except the hall (which has its own HUD): language, sound, accessible view. */
export function SceneChrome() {
  const t = useT()
  const view = useUiStore((s) => s.view)
  const setView = useUiStore((s) => s.setView)
  return (
    <div className="pointer-events-auto flex items-center justify-end gap-x-3 px-3 py-3 sm:px-5">
      <div className="flex shrink-0 items-center gap-2">
        <SoundButton />
        {view === '3d' ? (
          <button
            type="button"
            onClick={() => setView('2d')}
            aria-label={t.view2d}
            className="rounded-full bg-past px-3 py-1.5 text-sm font-semibold text-night hover:bg-white"
          >
            <span className="md:hidden" aria-hidden="true">2D</span>
            <span className="hidden md:inline">{t.view2d}</span>
          </button>
        ) : (
          webglAvailable() && (
            <button
              type="button"
              onClick={() => setView('3d')}
              className="rounded-full bg-memory px-3 py-1.5 text-sm font-semibold text-night hover:bg-white"
            >
              {t.view3dShort}
            </button>
          )
        )}
        <SettingsButton />
      </div>
    </div>
  )
}

/**
 * Layout shared by the story scenes: over the 3D canvas (transparent) or, in the accessible
 * 2D view, a plain dark page. Children carry their own `pointer-events-auto`.
 */
export function Stage({ children, bottom = false }: { children: ReactNode; bottom?: boolean }) {
  const view = useUiStore((s) => s.view)
  const align = bottom ? 'items-end' : 'items-center'
  if (view === '3d') {
    return (
      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col">
        <div className="bg-gradient-to-b from-night/90 to-transparent">
          <SceneChrome />
        </div>
        <div className={`flex min-h-0 flex-1 justify-center overflow-y-auto p-3 sm:p-6 ${align}`}>{children}</div>
      </div>
    )
  }
  return (
    <div className="flex min-h-svh flex-col bg-[radial-gradient(ellipse_at_top,rgba(125,211,252,0.16),transparent_65%)]">
      <SceneChrome />
      <main id="main" tabIndex={-1} className="flex flex-1 items-center justify-center p-4 outline-none">
        {children}
      </main>
    </div>
  )
}

export const stagePanel =
  'pointer-events-auto w-full max-w-lg rounded-3xl border border-white/20 bg-night/85 p-5 text-center shadow-2xl backdrop-blur sm:p-7'
