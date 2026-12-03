import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useMotionOff } from '../../hooks/useMotionOff'
import { useT } from '../../i18n'
import { calmMotion, goScene } from '../../lib/scenes'
import { setHum } from '../../three/ambient'
import { cine } from '../../three/cine'
import { useMuseumStore } from '../../store/useMuseumStore'
import { useUiStore } from '../../store/useUiStore'
import { Stage, stagePanel } from './Stage'

/** Scene 2 — the descent: narration lines + a year counter. Drives the staircase animation clock. */
export function StairsUI() {
  const t = useT()
  const off = useMotionOff()
  const [p, setP] = useState(0)
  const done = useRef(false)
  const skipBtn = useRef<HTMLButtonElement>(null)

  const finish = () => {
    if (done.current) return
    done.current = true
    cine.stairsT = 1
    useMuseumStore.getState().setIntroSeen(true)
    goScene('lobby', 'light')
  }

  useEffect(() => {
    skipBtn.current?.focus()
    setHum(true)
    const duration = (calmMotion() ? 8.5 : 6.8) * 1000
    const t0 = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const v = Math.min(1, (now - t0) / duration)
      cine.stairsT = v
      setP(v)
      if (v >= 1) finish()
      else raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      setHum(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const line = Math.min(t.stairsLines.length - 1, Math.floor(p * t.stairsLines.length))
  const announced = useRef(-1)
  useEffect(() => {
    if (announced.current === line) return
    announced.current = line
    useUiStore.getState().announce(t.stairsLines[line], true) // each line is read out too
  }, [line, t.stairsLines])

  const year = Math.round(2026 + 20 * p)
  return (
    <Stage bottom>
      <div className={`${stagePanel} bg-night/60`}>
        <h1 className="text-xs font-semibold tracking-widest text-memory uppercase">{t.stairsTitle}</h1>
        <p aria-hidden="true" className="font-display mt-2 text-6xl font-extrabold text-future tabular-nums [text-shadow:0_0_24px_rgba(125,211,252,0.7)] sm:text-7xl">
          {year}
        </p>
        <div className="mt-2 flex min-h-16 items-center justify-center">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={line}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: off ? 0.2 : 0.5 }}
              className="text-lg text-white sm:text-xl"
            >
              {t.stairsLines[line]}
            </motion.p>
          </AnimatePresence>
        </div>
        <button
          ref={skipBtn}
          type="button"
          onClick={finish}
          className="mt-3 rounded-full border border-white/40 px-6 py-2 font-semibold text-white hover:bg-white/10"
        >
          {t.skipStairs} ⏭
        </button>
      </div>
    </Stage>
  )
}
