import { useEffect, useRef } from 'react'
import { useModal } from '../hooks/useModal'
import { useActiveScene } from '../hooks/useActiveScene'
import { useT } from '../i18n'
import { initialDeepLink } from '../lib/deeplink'
import { useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'

/** Opens by itself once (after the intro in 3D), and again from the "?" button. */
export function Onboarding() {
  const open = useUiStore((s) => s.onboardingOpen)
  const scene = useActiveScene()
  const onboarded = useMuseumStore((s) => s.onboarded)

  useEffect(() => {
    // visitors arriving through a shared exhibit link go straight to it
    if (!onboarded && !initialDeepLink && !open && scene === 'hall') {
      useUiStore.getState().setOnboardingOpen(true)
    }
  }, [onboarded, open, scene])

  return open ? <Slides /> : null
}

function Slides() {
  const t = useT()
  const setOnboarded = useMuseumStore((s) => s.setOnboarded)
  const setOpen = useUiStore((s) => s.setOnboardingOpen)
  const dialog = useRef<HTMLDivElement>(null)

  const finish = () => {
    setOnboarded(true)
    setOpen(false)
  }
  useModal(dialog, finish, '[data-primary]')

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/80 p-4">
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="ob-title" className="mc-panel w-full max-w-lg p-5 sm:p-6">
        <h2 id="ob-title" className="font-pixel text-center text-sm text-memory sm:text-base">
          {t.howTitle}
        </h2>
        <ul className="mt-4 flex flex-col gap-2.5">
          {t.howRows.map((row) => (
            <li key={row.title} className="flex gap-3 border-2 border-black/60 bg-black/25 p-3">
              <span aria-hidden="true" className="mc-slot h-11 w-11 shrink-0 text-2xl">
                {row.icon}
              </span>
              <div className="min-w-0">
                <h3 className="font-semibold text-future">{row.title}</h3>
                <p className="mt-0.5 text-sm leading-snug text-slate-100">{row.text}</p>
              </div>
            </li>
          ))}
        </ul>
        <button
          type="button"
          data-primary
          onClick={finish}
          className="font-pixel mt-5 w-full rounded-full border-2 border-black bg-memory px-5 py-3 text-xs text-night shadow-[inset_-3px_-3px_0_rgba(0,0,0,0.25),inset_3px_3px_0_rgba(255,255,255,0.5)] hover:bg-white"
        >
          {t.howStart} ▶
        </button>
      </div>
    </div>
  )
}
