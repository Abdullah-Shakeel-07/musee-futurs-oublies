import { motion } from 'framer-motion'
import { useT } from '../i18n'
import { useMuseumStore } from '../store/useMuseumStore'
import { webglAvailable } from '../lib/webgl'
import { useUiStore } from '../store/useUiStore'
import type { Lang } from '../types'

const btn =
  'rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ' +
  'border-white/25 text-slate-200 hover:bg-white/10 ' +
  'aria-pressed:border-future aria-pressed:bg-future aria-pressed:text-night'

export function Toggle({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button type="button" className={btn} aria-pressed={pressed} onClick={onClick}>
      {children}
    </button>
  )
}

export function Header() {
  const t = useT()
  const { language, setLanguage, readableMode, setReadableMode, reducedMotion, setReducedMotion } =
    useMuseumStore()
  const setView = useUiStore((s) => s.setView)

  return (
    <header className="relative overflow-hidden px-5 pt-6 pb-10 text-center sm:pb-14">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-full bg-[radial-gradient(ellipse_at_top,rgba(125,211,252,0.18),transparent_65%)]"
      />
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-2 sm:justify-end">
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
        {webglAvailable() && (
          <button
            type="button"
            onClick={() => setView('3d')}
            className="rounded-full bg-memory px-4 py-1.5 text-sm font-semibold text-night hover:bg-white"
          >
            {t.view3d}
          </button>
        )}
        <Toggle pressed={reducedMotion} onClick={() => setReducedMotion(!reducedMotion)}>
          {t.reducedMotion}
        </Toggle>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="mx-auto mt-10 max-w-3xl"
      >
        <p aria-hidden="true" className="text-4xl">🕰️</p>
        <h1 className="mt-3 text-4xl leading-tight font-bold tracking-tight text-white sm:text-6xl">
          {t.title}
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
          {t.intro}
        </p>
        <p className="mt-6 text-lg font-semibold text-memory">{t.tagline}</p>
      </motion.div>
    </header>
  )
}
