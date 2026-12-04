import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useMotionOff } from '../../hooks/useMotionOff'
import { useT } from '../../i18n'
import { FRAGMENTS } from '../../lib/narrative'
import { playChime } from '../../three/ambient'
import { useMuseumStore } from '../../store/useMuseumStore'
import { useUiStore } from '../../store/useUiStore'

const GLITCH_MS = 700
const SHOW_MS = 7000

/**
 * "Memory flash": when a fragment is found, a short glitch, then its text appears.
 * The announcement itself is made by the aria-live region (see useFragmentWatcher).
 */
export function FragmentFlash() {
  const t = useT()
  const off = useMotionOff()
  const lang = useMuseumStore((s) => s.language)
  const celebration = useUiStore((s) => s.celebration)
  const [hidden, setHidden] = useState<number | null>(null)
  const [glitchDone, setGlitchDone] = useState<number | null>(null)
  const n = celebration?.n ?? null
  const shown = n !== null && n !== hidden ? n : null
  const glitch = !off && shown !== null && glitchDone !== shown

  useEffect(() => {
    if (n === null) return
    playChime()
    const g = window.setTimeout(() => setGlitchDone(n), GLITCH_MS)
    const h = window.setTimeout(() => setHidden(n), SHOW_MS)
    return () => {
      window.clearTimeout(g)
      window.clearTimeout(h)
    }
  }, [n, off])

  const frag = FRAGMENTS.find((f) => f.id === celebration?.id)
  return (
    <AnimatePresence>
      {shown !== null && frag && (
        <motion.div
          key={shown}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed top-32 left-1/2 z-[58] w-[min(92vw,28rem)] -translate-x-1/2 overflow-hidden rounded-2xl border border-future/60 bg-ink/95 px-5 py-4 text-center shadow-[0_0_40px_rgba(125,211,252,0.35)]"
        >
          {glitch ? (
            <motion.div
              aria-hidden="true"
              animate={{ x: [0, -8, 6, -3, 9, 0], skewX: [0, 12, -10, 6, 0], opacity: [1, 0.4, 1, 0.6, 1] }}
              transition={{ duration: GLITCH_MS / 1000, ease: 'linear' }}
              className="font-display py-3 text-2xl font-extrabold text-future [text-shadow:3px_0_#ff6b9a,-3px_0_#7dd3fc]"
            >
              ▒▓░ {frag.title[lang]} ░▓▒
            </motion.div>
          ) : (
            <>
              <p className="text-xs font-semibold tracking-widest text-future uppercase">✦ {t.flashTitle}</p>
              <p className="font-display mt-1 text-lg font-bold text-white">{frag.title[lang]}</p>
              <p className="mt-2 text-base leading-relaxed text-slate-100">{frag.text[lang]}</p>
              <button
                type="button"
                onClick={() => setHidden(shown)}
                className="mt-3 rounded-full border border-white/30 px-4 py-1 text-sm text-white hover:bg-white/10"
              >
                {t.dismiss}
              </button>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
