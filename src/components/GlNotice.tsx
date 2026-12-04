import { useEffect, useRef } from 'react'
import { useModal } from '../hooks/useModal'
import { useT } from '../i18n'
import { webglAvailable } from '../lib/webgl'
import { useUiStore } from '../store/useUiStore'

/** Shown once when the 3D view crashed or lost WebGL: the visit simply goes on in 2D, nothing is lost. */
export function GlNotice() {
  const lost = useUiStore((s) => s.glLost)
  return lost ? <Notice /> : null
}

function Notice() {
  const t = useT()
  const ref = useRef<HTMLDivElement>(null)
  const close = () => {
    useUiStore.setState({ glLost: false })
    document.getElementById('main')?.focus()
  }
  useModal(ref, close, '[data-primary]')
  // the 2D scene mounts a moment later and focuses its own heading: take the focus back
  useEffect(() => {
    const id = window.setTimeout(() => {
      if (!ref.current?.contains(document.activeElement)) ref.current?.querySelector<HTMLElement>('[data-primary]')?.focus()
    }, 500)
    return () => window.clearTimeout(id)
  }, [])
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/70 p-4">
      <div ref={ref} role="alertdialog" aria-modal="true" aria-labelledby="gl-title" aria-describedby="gl-text" className="mc-panel w-full max-w-md bg-night p-5 text-center">
        <h2 id="gl-title" className="font-display text-lg font-bold text-white">⚠️ {t.glLostTitle}</h2>
        <p id="gl-text" className="mt-2 text-sm leading-relaxed text-slate-100">{t.glLostText}</p>
        <div className="mt-4 flex flex-col items-center gap-2">
          <button type="button" data-primary onClick={close} className="min-h-11 w-full max-w-xs rounded-full bg-memory px-6 py-2.5 font-bold text-night hover:bg-white">
            {t.glContinue} →
          </button>
          {webglAvailable() && (
            <button type="button" onClick={() => useUiStore.getState().setView('3d')} className="min-h-11 rounded-full px-4 py-2 text-sm text-slate-300 underline hover:text-white">
              {t.glRetry}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
