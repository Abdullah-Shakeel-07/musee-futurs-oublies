import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { EXHIBITS } from '../../data/exhibits'
import { useMotionOff } from '../../hooks/useMotionOff'
import { goToExhibit } from '../../lib/navigate'
import { closePanel } from '../../lib/scenes'
import { useMuseumStore } from '../../store/useMuseumStore'
import { sfx } from '../sfx'

const SEGMENTS = 8
const COLORS = ['#7dd3fc', '#c4b5fd', '#ffc857', '#4ee08f', '#ff6b9a', '#7dd3fc', '#c4b5fd', '#ffc857']
const SPIN_MS = 3200

const TEXT = {
  fr: {
    title: 'La Roue du Temps',
    intro: 'Une mise d’un jeton : la roue s’arrête sur une exposition au hasard et t’y emmène.',
    spin: 'Tourner la roue (1 jeton)',
    noChips: 'Il te faut 1 jeton.',
    spinning: 'La roue tourne…',
    landed: (y: number, title: string) => `La roue s’arrête sur : ${y} — ${title}`,
    go: 'Y aller maintenant',
    flying: 'Direction l’exposition…',
    wheelLabel: 'Roue du Temps',
  },
  en: {
    title: 'The Wheel of Time',
    intro: 'Bet one chip: the wheel stops on a random exhibit and takes you there.',
    spin: 'Spin the wheel (1 chip)',
    noChips: 'You need 1 chip.',
    spinning: 'The wheel is spinning…',
    landed: (y: number, title: string) => `The wheel stops on: ${y} — ${title}`,
    go: 'Go there now',
    flying: 'Heading to the exhibit…',
    wheelLabel: 'Wheel of Time',
  },
}

const pt = (a: number, r: number) => [Math.sin(a) * r, -Math.cos(a) * r] as const

export function Wheel({ lang }: { lang: 'fr' | 'en' }) {
  const t = TEXT[lang]
  const off = useMotionOff()
  const chips = useMuseumStore((s) => s.chips)
  const [rot, setRot] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const [pick, setPick] = useState<{ id: string; year: number; title: string } | null>(null)
  const [wedges, setWedges] = useState(() => EXHIBITS.slice(0, SEGMENTS))
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const fly = (id: string) => {
    closePanel()
    window.setTimeout(() => goToExhibit(id), 120)
  }

  const spin = () => {
    if (spinning || !useMuseumStore.getState().spendChips(1)) return
    sfx.chip()
    const all = EXHIBITS
    const target = all[Math.floor(Math.random() * all.length)]
    const others = all.filter((e) => e.id !== target.id).sort(() => Math.random() - 0.5).slice(0, SEGMENTS - 1)
    const idx = Math.floor(Math.random() * SEGMENTS)
    const w = [...others]
    w.splice(idx, 0, target)
    setWedges(w)
    const landed = { id: target.id, year: target.year, title: target.title[lang] }
    setPick(null)
    if (off) {
      setPick(landed) // reduced motion: the result straight away
      sfx.good()
      return
    }
    setSpinning(true)
    const deg = 360 * 5 + (360 - (idx * (360 / SEGMENTS) + 360 / SEGMENTS / 2))
    setRot((r) => r - (r % 360) + deg)
    // ticks that slow down
    let at = 0
    for (let k = 0; at < SPIN_MS - 200; k++) {
      timers.current.push(window.setTimeout(sfx.tick, at))
      at += 70 + k * k * 1.6
    }
    timers.current.push(
      window.setTimeout(() => {
        setSpinning(false)
        setPick(landed)
        sfx.good()
        timers.current.push(window.setTimeout(() => fly(landed.id), 1600))
      }, SPIN_MS),
    )
  }

  const seg = (2 * Math.PI) / SEGMENTS
  return (
    <div className="text-center">
      <p className="text-sm text-slate-100">{t.intro}</p>
      <div className="relative mx-auto mt-3 h-56 w-56">
        <div aria-hidden="true" className="absolute -top-1 left-1/2 z-10 -translate-x-1/2 text-2xl text-past drop-shadow">▼</div>
        <motion.svg
          role="img"
          aria-label={t.wheelLabel}
          viewBox="-100 -100 200 200"
          className="h-full w-full"
          animate={{ rotate: rot }}
          transition={off ? { duration: 0 } : { duration: SPIN_MS / 1000, ease: [0.15, 0.75, 0.2, 1] }}
        >
          {wedges.map((e, k) => {
            const a0 = k * seg
            const a1 = (k + 1) * seg
            const [x0, y0] = pt(a0, 96)
            const [x1, y1] = pt(a1, 96)
            const [ix, iy] = pt(a0 + seg / 2, 66)
            return (
              <g key={e.id + k}>
                <path d={`M0 0 L${x0} ${y0} A96 96 0 0 1 ${x1} ${y1} Z`} fill={COLORS[k]} fillOpacity="0.35" stroke="#0b1020" strokeWidth="2" />
                <text x={ix} y={iy} fontSize="22" textAnchor="middle" dominantBaseline="middle" transform={`rotate(${((a0 + seg / 2) * 180) / Math.PI} ${ix} ${iy})`}>
                  {e.icon}
                </text>
              </g>
            )
          })}
          <circle r="14" fill="#0b1020" stroke="#ffc857" strokeWidth="3" />
        </motion.svg>
      </div>

      <div role="status" aria-live="assertive" className="mt-2 min-h-10 text-sm font-semibold text-white">
        {spinning ? t.spinning : pick ? t.landed(pick.year, pick.title) : ''}
      </div>

      <button
        type="button"
        data-primary
        disabled={spinning || chips < 1}
        onClick={spin}
        className="mt-2 w-full rounded-full bg-past px-5 py-2 font-semibold text-night hover:bg-white disabled:opacity-40"
      >
        🎡 {t.spin}
      </button>
      {chips < 1 && <p className="mt-1 text-xs text-slate-300">{t.noChips}</p>}
      {pick && !spinning && (
        <button type="button" onClick={() => fly(pick.id)} className="mt-2 w-full rounded-full border border-white/40 px-5 py-2 text-sm font-semibold text-white hover:bg-white/10">
          {off ? t.go : `${t.flying} · ${t.go}`}
        </button>
      )}
    </div>
  )
}
