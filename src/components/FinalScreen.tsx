import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { useModal } from '../hooks/useModal'
import { useMotionOff } from '../hooks/useMotionOff'
import { useT } from '../i18n'
import { useAverageMemory } from '../lib/progress'
import { shareOrCopy } from '../lib/share'
import { EXHIBITS } from '../data/exhibits'
import { useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'

const SPARKS = ['✨', '🌟', '💫', '⭐', '🌠', '✨', '💫', '🌟', '✨', '⭐']

/** Opens once when the average memory reaches 90%: "The future is saved!" + summary + share. */
export function FinalScreen() {
  const avg = useAverageMemory()
  const celebrated = useMuseumStore((s) => s.celebrated)
  const view = useUiStore((s) => s.view)
  const introDone = useUiStore((s) => s.introDone)
  const onboardingOpen = useUiStore((s) => s.onboardingOpen)
  const open = useUiStore((s) => s.finalOpen)

  const should = avg >= 90 && !celebrated && !onboardingOpen && (view === '2d' || introDone)
  useEffect(() => {
    if (should !== open) useUiStore.setState({ finalOpen: should })
  }, [should, open])

  return open ? <Screen /> : null
}

function Screen() {
  const t = useT()
  const off = useMotionOff()
  const { visited, restoredIds, timeSpent, donated, setCelebrated } = useMuseumStore()
  const announce = useUiStore((s) => s.announce)
  const dialog = useRef<HTMLDivElement>(null)
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null)
  const total = EXHIBITS.length + donated.length

  const close = () => setCelebrated(true)
  useModal(dialog, close, '[data-primary]')

  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}`
    const r = await shareOrCopy({ title: t.title, text: t.shareText, url })
    if (r === 'copied') announce(t.linkCopied)
    else if (r === 'failed') setFallbackUrl(url)
  }

  const stats: [string, string][] = [
    [t.sumVisited, `${Object.keys(visited).length} / ${total}`],
    [t.sumRestored, String(Object.keys(restoredIds).length)],
    [t.sumTime, t.duration(timeSpent)],
  ]

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/85 p-4">
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="final-title"
        className="relative my-auto w-full max-w-md overflow-hidden rounded-3xl border border-past/50 bg-night p-6 text-center shadow-[0_0_80px_rgba(245,194,107,0.25)]"
      >
        {!off &&
          SPARKS.map((s, i) => (
            <motion.span
              key={i}
              aria-hidden="true"
              className="pointer-events-none absolute top-2 text-lg"
              style={{ left: `${5 + i * 10}%` }}
              animate={{ y: [0, -8, 0], opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 3, repeat: Infinity, delay: i * 0.25 }}
            >
              {s}
            </motion.span>
          ))}
        <p aria-hidden="true" className="text-6xl">
          🎉
        </p>
        <h2 id="final-title" className="mt-3 text-2xl font-bold text-past sm:text-3xl">
          {t.saved}
        </h2>
        <p className="mt-2 text-slate-200">{t.savedSub}</p>

        <dl className="mt-5 grid grid-cols-3 gap-2">
          {stats.map(([label, value]) => (
            <div key={label} className="rounded-xl border border-white/15 bg-white/[0.04] px-2 py-3">
              <dd className="font-display text-lg font-bold text-white">{value}</dd>
              <dt className="mt-1 text-xs text-slate-300">{label}</dt>
            </div>
          ))}
        </dl>

        <p className="mt-5 text-xl font-semibold text-memory">{t.finalLine}</p>

        {fallbackUrl && (
          <input
            readOnly
            aria-label={t.copyLink}
            value={fallbackUrl}
            onFocus={(e) => e.currentTarget.select()}
            className="mt-3 w-full rounded-lg border border-white/30 bg-ink px-3 py-2 text-sm text-white"
          />
        )}

        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            data-primary
            onClick={share}
            className="rounded-full bg-past px-5 py-2 font-semibold text-night hover:bg-white"
          >
            🔗 {t.shareWin}
          </button>
          <button
            type="button"
            onClick={close}
            className="rounded-full border border-white/30 px-5 py-2 font-medium text-white hover:bg-white/10"
          >
            {t.keepGoing}
          </button>
        </div>
      </div>
    </div>
  )
}
