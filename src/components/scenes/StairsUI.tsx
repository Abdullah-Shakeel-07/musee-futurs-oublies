import { useEffect, useRef, useState } from 'react'
import { DESCENT, UI } from '../../data/story'
import { useT } from '../../i18n'
import { goScene } from '../../lib/scenes'
import { setHum } from '../../three/ambient'
import { cine, hurryJourney, skipJourney } from '../../three/cine'
import { useMuseumStore } from '../../store/useMuseumStore'
import { useUiStore } from '../../store/useUiStore'
import { Typewriter } from '../Typewriter'
import { Stage } from './Stage'

const HOLD_MS = 1800 // fallback mode only
const WHEEL_GAP_MS = 500

/** Which line belongs to the current point of the camera's walk down (journey mode). */
const lineFromJourney = () => {
  const j = cine.journey
  const s = (j.s - j.stairsFrom + 1) / (j.stairsTo - j.stairsFrom)
  return Math.max(0, Math.min(DESCENT.length - 1, Math.floor(s * DESCENT.length)))
}

/**
 * Scene 2 — the descent. In 3D the camera walks down one continuous path and the lines simply
 * follow it: clicking or scrolling hurries the walk along (smoothly), Skip fast-forwards it.
 * Without the 3D journey (2D view / reduced motion) the lines advance on their own or on click.
 */
export function StairsUI() {
  const t = useT()
  const lang = useMuseumStore((s) => s.language)
  const journey = cine.journey.active
  const [line, setLine] = useState(() => (journey ? lineFromJourney() : 0))
  const [typed, setTyped] = useState(false)
  const [skip, setSkip] = useState(0)
  const state = useRef({ line, typed })
  const done = useRef(false)
  useEffect(() => {
    state.current = { line, typed }
  })

  const finishFallback = () => {
    if (done.current) return
    done.current = true
    useMuseumStore.getState().setIntroSeen(true)
    goScene('lobby', 'dark')
  }
  const next = () => {
    if (!state.current.typed) return setSkip((n) => n + 1)
    if (cine.journey.active) return hurryJourney()
    if (state.current.line >= DESCENT.length - 1) return finishFallback()
    setTyped(false)
    setLine(state.current.line + 1)
  }
  const skipAll = () => {
    if (cine.journey.active) skipJourney()
    else finishFallback()
  }

  // journey mode: follow the camera's position on the path
  useEffect(() => {
    useMuseumStore.getState().setIntroSeen(true)
    setHum(true)
    let raf = 0
    const tick = () => {
      if (cine.journey.active) {
        const l = lineFromJourney()
        if (l !== state.current.line) {
          setTyped(false)
          setLine(l)
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    let lastWheel = 0
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY <= 0 || performance.now() - lastWheel < WHEEL_GAP_MS) return
      lastWheel = performance.now()
      next()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && /^(BUTTON|A|INPUT)$/.test(e.target.tagName)) return
      if ([' ', 'Enter', 'ArrowDown', 'PageDown'].includes(e.key)) {
        e.preventDefault()
        next()
      }
    }
    window.addEventListener('wheel', onWheel, { passive: true })
    window.addEventListener('keydown', onKey)
    return () => {
      cancelAnimationFrame(raf)
      setHum(false)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKey)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // fallback mode: a typed line moves on after a short hold
  useEffect(() => {
    if (!typed || cine.journey.active) return
    const id = window.setTimeout(next, HOLD_MS)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typed, line])

  useEffect(() => {
    useUiStore.getState().announce(DESCENT[line][lang], true)
  }, [line, lang])

  return (
    <Stage>
      {/* the whole screen listens: click anywhere to go on */}
      <div className="pointer-events-auto absolute inset-0 -z-10" onClick={next} aria-hidden="true" />
      <div className="pointer-events-none relative flex w-full max-w-3xl flex-col items-center gap-6 text-center">
        <div className="absolute -inset-x-24 -inset-y-16 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(33,25,54,0.85),transparent_70%)]" />
        <p className="min-h-[2.6em] text-3xl leading-tight font-medium text-white [text-shadow:0_2px_20px_#000] sm:text-4xl">
          <Typewriter key={line} text={DESCENT[line][lang]} speed={34} skip={skip} silent onDone={() => setTyped(true)} />
        </p>
        <p aria-hidden="true" className="flex items-center gap-2 text-sm text-memory">
          {DESCENT.map((_, i) => (
            <span key={i} className={`h-1.5 rounded-full transition-all duration-500 ${i === line ? 'w-6 bg-future' : i < line ? 'w-1.5 bg-memory' : 'w-1.5 bg-white/25'}`} />
          ))}
        </p>
      </div>
      <button
        type="button"
        onClick={skipAll}
        className="pointer-events-auto absolute right-5 bottom-5 rounded-full border border-white/25 px-4 py-1.5 text-xs text-slate-300 hover:bg-white/10 hover:text-white"
      >
        {t.skipStairs} ⏭
      </button>
      <span className="sr-only">{UI.scrollHint[lang]}</span>
    </Stage>
  )
}
