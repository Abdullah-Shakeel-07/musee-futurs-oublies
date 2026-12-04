import { lazy, Suspense, useEffect } from 'react'
import { useMotionOff } from '../hooks/useMotionOff'
import { useT } from '../i18n'
import { spaLink } from '../lib/route'
import { webglAvailable } from '../lib/webgl'
import { useMuseumStore } from '../store/useMuseumStore'
import type { Lang } from '../types'

const NotFoundScene = lazy(() => import('../three/NotFoundScene'))

/** Themed 404: a broken time portal in a starfield. */
export function NotFound() {
  const t = useT()
  const off = useMotionOff()
  const { language, setLanguage } = useMuseumStore()

  useEffect(() => {
    document.documentElement.lang = language
    document.title = `404 — ${t.nfTitle}`
  }, [language, t.nfTitle])

  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden bg-night px-6 text-center">
      {/* CSS fallback starfield, always there under the 3D scene */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(124,107,255,0.25),transparent_60%),radial-gradient(circle_at_20%_30%,rgba(255,255,255,0.5)_0,transparent_1.5px),radial-gradient(circle_at_70%_60%,rgba(255,255,255,0.4)_0,transparent_1.5px),radial-gradient(circle_at_40%_80%,rgba(255,255,255,0.4)_0,transparent_1.5px)]"
      />
      {webglAvailable() && (
        <Suspense fallback={null}>
          <NotFoundScene motionOff={off} />
        </Suspense>
      )}

      <div className="absolute top-4 right-4 z-10 flex gap-2" role="group" aria-label={t.language}>
        {(['fr', 'en'] as Lang[]).map((l) => (
          <button
            key={l}
            type="button"
            aria-pressed={language === l}
            onClick={() => setLanguage(l)}
            className="rounded-full border border-white/30 px-3 py-1.5 text-sm font-medium text-slate-100 hover:bg-white/10 aria-pressed:border-future aria-pressed:bg-future aria-pressed:text-night"
          >
            <span lang={l}>{l.toUpperCase()}</span>
          </button>
        ))}
      </div>

      <main className="relative z-10 mt-64 sm:mt-80">
        <p className="text-7xl font-black tracking-widest text-memory/90 [text-shadow:0_0_30px_rgba(196,181,253,0.7)] sm:text-8xl">
          404
        </p>
        <h1 className="mt-4 text-3xl font-bold text-white sm:text-5xl">{t.nfTitle}</h1>
        <p className="mx-auto mt-3 max-w-md text-slate-300">{t.nfSub}</p>
        <p className="mx-auto mt-2 max-w-md text-sm text-past">🎰 {t.nfCasino}</p>
        <a
          href="/"
          onClick={spaLink('/')}
          className="mt-8 inline-block rounded-full bg-memory px-7 py-3 font-semibold text-night hover:bg-white"
        >
          ⏪ {t.nfBack}
        </a>
      </main>
    </div>
  )
}
