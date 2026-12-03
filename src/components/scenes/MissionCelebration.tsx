import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { MISSIONS } from '../../data/missions'
import { useMotionOff } from '../../hooks/useMotionOff'
import { useT } from '../../i18n'
import { playChime } from '../../three/ambient'
import { useMuseumStore } from '../../store/useMuseumStore'
import { useUiStore } from '../../store/useUiStore'

const SPARKS = ['✨', '🌟', '💫', '⭐', '✨', '💫']

/** A short celebration each time a mission is completed (the announcement is read by the aria-live region). */
export function MissionCelebration() {
  const t = useT()
  const off = useMotionOff()
  const lang = useMuseumStore((s) => s.language)
  const celebration = useUiStore((s) => s.celebration)
  const [hidden, setHidden] = useState<number | null>(null)
  const shown = celebration && celebration.n !== hidden ? celebration.n : null

  useEffect(() => {
    if (!celebration) return
    playChime()
    const n = celebration.n
    const id = window.setTimeout(() => setHidden(n), 3200)
    return () => window.clearTimeout(id)
  }, [celebration])

  const mission = MISSIONS.find((m) => m.id === celebration?.id)
  return (
    <AnimatePresence>
      {shown !== null && mission && (
        <motion.div
          key={shown}
          aria-hidden="true"
          initial={off ? { opacity: 0 } : { opacity: 0, y: -24, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0 }}
          className="pointer-events-none fixed top-16 left-1/2 z-[58] w-[min(92vw,26rem)] -translate-x-1/2 overflow-hidden rounded-2xl border border-past/60 bg-ink px-5 py-3 text-center shadow-[0_0_40px_rgba(245,194,107,0.35)]"
        >
          {!off &&
            SPARKS.map((s, i) => (
              <motion.span
                key={i}
                className="absolute top-1"
                style={{ left: `${8 + i * 16}%` }}
                animate={{ y: [0, -6, 0], opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.15 }}
              >
                {s}
              </motion.span>
            ))}
          <p className="text-xs font-semibold tracking-widest text-past uppercase">🎉 {t.missionAccomplished('').replace(/\s*:\s*$/, '')}</p>
          <p className="mt-1 font-semibold text-white">{mission.title[lang]}</p>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
