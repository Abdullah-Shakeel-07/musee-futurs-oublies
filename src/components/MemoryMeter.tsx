import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { useMotionOff } from '../hooks/useMotionOff'
import { useT } from '../i18n'
import { useMuseumStore } from '../store/useMuseumStore'
import { EXHIBITS } from '../data/exhibits'
import { useUiStore } from '../store/useUiStore'
import { SharedMemorySummary } from './SharedMemory'

export function MemoryMeter({ compact = false }: { compact?: boolean }) {
  const t = useT()
  const off = useMotionOff()
  const memory = useMuseumStore((s) => s.memory)
  const announce = useUiStore((s) => s.announce)
  const visitedCount = useMuseumStore((s) => Object.keys(s.visited).length)
  const total = useMuseumStore((s) => EXHIBITS.length + s.donated.length)

  const values = Object.values(memory)
  const percent = values.length
    ? Math.round(values.reduce((a, b) => a + b, 0) / values.length)
    : 0
  const saved = percent >= 90

  const wasSaved = useRef(false)
  useEffect(() => {
    if (saved && !wasSaved.current) announce(t.saved, true)
    wasSaved.current = saved
  }, [saved, announce, t.saved])

  return (
    <section
      aria-label={t.memoryFuture}
      className={`sticky top-0 z-30 border-y border-white/10 bg-night/85 px-4 backdrop-blur sm:px-5 ${compact ? 'py-1.5' : 'py-3'}`}
    >
      <div className="mx-auto max-w-3xl">
        <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm sm:text-base">
          <span className="truncate font-semibold text-white">{t.memoryFuture}</span>
          <span className="text-xs text-slate-300 sm:text-sm">{t.visitedCount(visitedCount, total)}</span>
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
        {!compact && <SharedMemorySummary className="mt-1.5 text-center" />}
      </div>
    </section>
  )
}
