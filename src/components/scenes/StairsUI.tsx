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

/** Each memory flash lives in a slice of the descent (0–1). */
const FLASH_AT: [number, number][] = [
  [0.14, 0.34],
  [0.4, 0.6],
  [0.66, 0.84],
]
const ECHO_AT = 0.86

/** Simple shapes only: a city in the rain, a voice, a face. */
function FlashArt({ i }: { i: number }) {
  if (i === 0)
    return (
      <div className="flex h-32 items-end gap-1.5">
        {[40, 90, 60, 120, 75, 100, 50].map((h, k) => (
          <div key={k} style={{ height: h }} className="w-6 rounded-t bg-gradient-to-t from-cyan-900 to-future shadow-[0_0_18px_rgba(125,211,252,0.6)]" />
        ))}
      </div>
    )
  if (i === 1)
    return (
      <div className="relative grid h-32 w-32 place-items-center">
        {[1, 0.7, 0.4].map((s) => (
          <div key={s} style={{ transform: `scale(${s})` }} className="absolute inset-0 rounded-full border-2 border-memory shadow-[0_0_20px_rgba(196,181,253,0.7)]" />
        ))}
      </div>
    )
  return (
    <div className="relative h-32 w-24 rounded-[50%] bg-gradient-to-b from-slate-300/60 to-slate-500/10 shadow-[0_0_24px_rgba(255,255,255,0.4)]">
      <span className="absolute top-12 left-6 h-2 w-2 rounded-full bg-night" />
      <span className="absolute top-12 right-6 h-2 w-2 rounded-full bg-night" />
    </div>
  )
}

/** Scene 2 — a short descent (~4 s) with three memory flashes, then ÉCHO wakes up. */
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
    const duration = (calmMotion() ? 5.5 : 4.2) * 1000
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

  const flash = FLASH_AT.findIndex(([a, b]) => p >= a && p < b)
  const echo = p >= ECHO_AT
  const line = echo ? t.echoWakes : flash >= 0 ? t.stairsLines[flash] : ''
  const announced = useRef('')
  useEffect(() => {
    if (!line || announced.current === line) return
    announced.current = line
    useUiStore.getState().announce(line, true) // each flash is read out too
  }, [line])

  const year = Math.round(2026 + 20 * p)
  return (
    <>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9] grid place-items-center pb-40">
        <AnimatePresence>
          {flash >= 0 && !echo && (
            <motion.div
              key={flash}
              initial={{ opacity: 0 }}
              animate={off ? { opacity: 0.85 } : { opacity: [0, 1, 0.3, 0.9, 0.2, 0.85], x: [0, -10, 8, -4, 6, 0], skewX: [0, 14, -10, 4, 0, 0] }}
              exit={{ opacity: 0 }}
              transition={{ duration: off ? 0.2 : 0.7, ease: 'linear' }}
              className="[filter:drop-shadow(3px_0_#ff6b9a)_drop-shadow(-3px_0_#7dd3fc)]"
            >
              <FlashArt i={flash} />
            </motion.div>
          )}
          {echo && (
            <motion.div key="echo" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} className="h-10 w-10 rounded-full bg-future shadow-[0_0_40px_14px_rgba(125,211,252,0.7)]" />
          )}
        </AnimatePresence>
      </div>
      <Stage bottom>
        <div className={`${stagePanel} bg-night/60`}>
          <h1 className="text-xs font-semibold tracking-widest text-memory uppercase">{t.stairsTitle}</h1>
          <p aria-hidden="true" className="font-display mt-2 text-5xl font-extrabold text-future tabular-nums [text-shadow:0_0_24px_rgba(125,211,252,0.7)] sm:text-6xl">
            {year}
          </p>
          <p className="mt-2 flex min-h-8 items-center justify-center text-lg text-white sm:text-xl">{line}</p>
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
    </>
  )
}
