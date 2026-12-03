import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useMotionOff } from '../hooks/useMotionOff'
import { useT } from '../i18n'
import { useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'

const SPARKS = ['✨', '🌟', '💫', '⭐', '✨', '🌠', '💫', '🌟']

export function MemoryMeter({ compact = false }: { compact?: boolean }) {
  const t = useT()
  const off = useMotionOff()
  const memory = useMuseumStore((s) => s.memory)
  const announce = useUiStore((s) => s.announce)

  const values = Object.values(memory)
  const percent = values.length
    ? Math.round(values.reduce((a, b) => a + b, 0) / values.length)
    : 0
  const saved = percent >= 90

  const wasSaved = useRef(false)
  useEffect(() => {
    if (saved && !wasSaved.current) announce(t.saved)
    wasSaved.current = saved
  }, [saved, announce, t.saved])

  return (
    <section
      aria-label={t.memoryFuture}
      className={`sticky top-0 z-30 border-y border-white/10 bg-night/85 px-4 backdrop-blur sm:px-5 ${compact ? 'py-1.5' : 'py-3'}`}
    >
      <div className="mx-auto max-w-3xl">
        <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm sm:text-base">
          <span className="font-semibold text-white">{t.memoryFuture}</span>
          <span className="font-bold text-future tabular-nums">{percent}%</span>
        </div>
        <div
          role="progressbar"
          aria-label={t.memoryFuture}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="h-3 overflow-hidden rounded-full bg-white/10"
        >
          <motion.div
            className={`h-full rounded-full ${saved ? 'bg-past' : 'bg-gradient-to-r from-memory to-future'}`}
            animate={{ width: `${percent}%` }}
            transition={{ duration: off ? 0 : 0.8, ease: 'easeOut' }}
          />
        </div>

        <AnimatePresence>
          {saved && (
            <motion.div
              initial={off ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={off ? { opacity: 0 } : { opacity: 0, height: 0 }}
              className="relative overflow-hidden text-center"
            >
              {!off &&
                SPARKS.map((s, i) => (
                  <motion.span
                    key={i}
                    aria-hidden="true"
                    className="absolute top-2"
                    style={{ left: `${8 + i * 12}%` }}
                    initial={{ y: 10, opacity: 0 }}
                    animate={{ y: [-4, -18, -4], opacity: [0, 1, 0.6] }}
                    transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.2 }}
                  >
                    {s}
                  </motion.span>
                ))}
              <p className="pt-3 text-xl font-bold text-past">🎉 {t.saved}</p>
              <p className="text-sm text-slate-300">{t.savedSub}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  )
}
