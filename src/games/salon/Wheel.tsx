import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { EXHIBITS } from '../../data/exhibits'
import { useMotionOff } from '../../hooks/useMotionOff'
import { openEcho } from '../../lib/echoSignals'
import { goToExhibit } from '../../lib/navigate'
import { closePanel } from '../../lib/scenes'
import { useMuseumStore } from '../../store/useMuseumStore'
import { useUiStore } from '../../store/useUiStore'
import { sfx } from '../sfx'

/**
 * La Roue du Temps: bet 1 chip, win a clear prize (chips, a free ÉCHO hint, restored memory,
 * or the JACKPOT). Nothing here ever moves the visitor: after the result, a SECONDARY button may
 * suggest an exhibit ("la roue te conseille"), and only a click on it goes there.
 */
type PrizeId = 'double' | 'plus3' | 'hint' | 'memory' | 'jackpot' | 'lost'

interface Prize {
  id: PrizeId
  icon: string
  /** chips credited (the bet is already spent) */
  chips: number
  /** how likely, out of 100 across the 8 wedges */
  weight: number
  color: string
}

// wedge order = visual order (clockwise from the top)
const WEDGES: Prize[] = [
  { id: 'jackpot', icon: '🎰', chips: 10, weight: 4, color: '#ffc857' },
  { id: 'lost', icon: '💨', chips: 0, weight: 18, color: '#64748b' },
  { id: 'double', icon: '🪙', chips: 2, weight: 12, color: '#4ee08f' },
  { id: 'hint', icon: '💡', chips: 0, weight: 12, color: '#c4b5fd' },
  { id: 'plus3', icon: '✨', chips: 3, weight: 10, color: '#7dd3fc' },
  { id: 'lost', icon: '💨', chips: 0, weight: 18, color: '#64748b' },
  { id: 'memory', icon: '🧠', chips: 0, weight: 14, color: '#ff6b9a' },
  { id: 'double', icon: '🪙', chips: 2, weight: 12, color: '#4ee08f' },
]
const SEGMENTS = WEDGES.length
const SPIN_MS = 3200
const MEMORY_BONUS = 30

const TEXT = {
  fr: {
    intro: 'Mise : 1 jeton. Tu peux gagner des jetons, un indice gratuit, un souvenir restauré, ou le JACKPOT.',
    bet: (n: number) => `Mise : 1 jeton · tu en as ${n}`,
    spin: 'Tourner la roue',
    again: 'Tourner encore',
    noChips: 'Il te faut 1 jeton : gagne-en avec « Vrai ou inventé ? » (mise gratuite à 0 jeton).',
    spinning: 'La roue tourne…',
    wheelLabel: 'Roue du Temps',
    prizesTitle: 'Les lots',
    names: { double: '×2 jetons', plus3: '+3 jetons', hint: 'Indice gratuit', memory: `Souvenir restauré +${MEMORY_BONUS} %`, jackpot: 'JACKPOT', lost: 'Perdu…' } as Record<PrizeId, string>,
    short: { double: '×2', plus3: '+3', hint: 'Indice', memory: `+${MEMORY_BONUS} %`, jackpot: 'JACKPOT', lost: 'Perdu' } as Record<PrizeId, string>,
    detail: {
      double: 'Ta mise est doublée : +2 jetons.',
      plus3: '+3 jetons dans ta poche.',
      hint: 'Ton prochain indice d’ÉCHO est gratuit, sans attente.',
      memory: (y: number, title: string, n: number) => `${y} — ${title} remonte à ${n} %.`,
      jackpot: '+10 jetons ! La roue s’emballe !',
      lost: 'Pas cette fois. Retente ta chance…',
    },
    youWon: 'Tu gagnes',
    youLost: 'Perdu',
    chipsNow: 'Jetons',
    askEcho: 'Demander un indice à ÉCHO',
    advice: (y: number) => `La roue te conseille : ${y}, ce souvenir s’efface`,
    adviceGo: 'Y aller',
    reason: (n: number) => `Il est à ${n} % : le plus fragile de ton musée.`,
    reasonNew: 'Tu ne l’as pas encore regardé.',
  },
  en: {
    intro: 'Bet: 1 chip. You can win chips, a free hint, a restored memory, or the JACKPOT.',
    bet: (n: number) => `Bet: 1 chip · you have ${n}`,
    spin: 'Spin the wheel',
    again: 'Spin again',
    noChips: 'You need 1 chip: win some with “Real or invented?” (free bet at 0 chips).',
    spinning: 'The wheel is spinning…',
    wheelLabel: 'Wheel of Time',
    prizesTitle: 'Prizes',
    names: { double: '×2 chips', plus3: '+3 chips', hint: 'Free hint', memory: `Memory restored +${MEMORY_BONUS}%`, jackpot: 'JACKPOT', lost: 'Lost…' } as Record<PrizeId, string>,
    short: { double: '×2', plus3: '+3', hint: 'Hint', memory: `+${MEMORY_BONUS}%`, jackpot: 'JACKPOT', lost: 'Lost' } as Record<PrizeId, string>,
    detail: {
      double: 'Your bet is doubled: +2 chips.',
      plus3: '+3 chips in your pocket.',
      hint: 'Your next ECHO hint is free, no waiting.',
      memory: (y: number, title: string, n: number) => `${y} — ${title} climbs to ${n}%.`,
      jackpot: '+10 chips! The wheel goes wild!',
      lost: 'Not this time. Try again…',
    },
    youWon: 'You win',
    youLost: 'Lost',
    chipsNow: 'Chips',
    askEcho: 'Ask ECHO for a hint',
    advice: (y: number) => `The wheel suggests: ${y}, this memory is fading`,
    adviceGo: 'Go there',
    reason: (n: number) => `It is at ${n}%: the most fragile in your museum.`,
    reasonNew: 'You have not looked at it yet.',
  },
}

interface Result {
  prize: Prize
  from: number
  to: number
  memory?: { id: string; year: number; title: string; value: number }
}

const pt = (a: number, r: number) => [Math.sin(a) * r, -Math.cos(a) * r] as const

/** The weakest future memory still worth saving: this is what the wheel suggests (rules only, no AI call). */
function weakestMemory() {
  const { memory, visited } = useMuseumStore.getState()
  return EXHIBITS.filter((e) => e.era === 'future' && (memory[e.id] ?? 0) < 100).sort(
    (a, b) => (memory[a.id] ?? 0) - (memory[b.id] ?? 0) || Number(!!visited[a.id]) - Number(!!visited[b.id]) || a.year - b.year,
  )[0]
}

function CountUp({ from, to, off }: { from: number; to: number; off: boolean }) {
  const [v, setV] = useState(off ? to : from)
  useEffect(() => {
    if (off || from === to) return
    const t0 = performance.now()
    let raf = requestAnimationFrame(function step(now) {
      const k = Math.min(1, (now - t0) / 900)
      setV(Math.round(from + (to - from) * k))
      if (k < 1) raf = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(raf)
  }, [from, to, off])
  return <span>{off ? to : v}</span>
}

const rnd = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453
  return x - Math.floor(x)
}

function Confetti({ n, big }: { n: number; big: boolean }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 flex justify-center">
      {Array.from({ length: n }, (_, i) => {
        const x = (rnd(i, 1) - 0.5) * (big ? 360 : 220)
        const y = -(40 + rnd(i, 2) * (big ? 200 : 110))
        return (
          <motion.span
            key={i}
            className="absolute h-2 w-1.5 rounded-sm"
            style={{ background: ['#ffc857', '#c4b5fd', '#4ee08f', '#7dd3fc', '#ff6b9a'][i % 5] }}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
            animate={{ x, y: [0, y, y + 140], opacity: [1, 1, 0], rotate: rnd(i, 3) * 540 - 270 }}
            transition={{ duration: big ? 2.2 : 1.4, delay: rnd(i, 4) * 0.25, ease: 'easeOut' }}
          />
        )
      })}
    </div>
  )
}

export function Wheel({ lang }: { lang: 'fr' | 'en' }) {
  const t = TEXT[lang]
  const off = useMotionOff()
  const chips = useMuseumStore((s) => s.chips)
  const mem = useMuseumStore((s) => s.memory)
  const [rot, setRot] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const [landedAt, setLandedAt] = useState<number | null>(null)
  const timers = useRef<number[]>([])
  const pending = useRef<(() => void) | null>(null)

  // closing the panel mid-spin must not lose the prize
  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout)
      pending.current?.()
      pending.current = null
    },
    [],
  )

  const fly = (id: string) => {
    closePanel()
    window.setTimeout(() => goToExhibit(id), 120)
  }

  const spin = () => {
    if (spinning || !useMuseumStore.getState().spendChips(1)) return
    sfx.chip()
    const from = useMuseumStore.getState().chips
    // weighted draw over the wedges
    let roll = Math.random() * WEDGES.reduce((a, w) => a + w.weight, 0)
    let idx = 0
    for (; idx < SEGMENTS - 1; idx++) {
      roll -= WEDGES[idx].weight
      if (roll < 0) break
    }
    const prize = WEDGES[idx]
    const target = prize.id === 'memory' ? weakestMemory() : undefined

    const settle = () => {
      pending.current = null
      const m = useMuseumStore.getState()
      let memory: Result['memory']
      if (prize.chips) m.earnChips(prize.chips)
      if (prize.id === 'hint') useUiStore.setState({ echoHintReadyAt: 0 })
      if (prize.id === 'memory' && target) {
        m.restore(target.id, MEMORY_BONUS)
        memory = { id: target.id, year: target.year, title: target.title[lang], value: useMuseumStore.getState().memory[target.id] ?? 0 }
      }
      return { prize, from, to: useMuseumStore.getState().chips, memory } satisfies Result
    }
    const reveal = () => {
      const r = settle()
      setSpinning(false)
      setResult(r)
      if (prize.id === 'jackpot') sfx.jackpot()
      else if (prize.id === 'lost') sfx.lose()
      else sfx.win()
      useUiStore.getState().announce(`${prize.id === 'lost' ? t.youLost : t.youWon} : ${t.names[prize.id]}`, true)
    }

    setResult(null)
    setLandedAt(null)
    if (off) {
      setLandedAt(idx)
      reveal() // reduced motion: the result straight away
      return
    }
    setSpinning(true)
    pending.current = () => void settle()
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
        setLandedAt(idx)
        reveal()
      }, SPIN_MS),
    )
  }

  const seg = (2 * Math.PI) / SEGMENTS
  const advice = result && !spinning ? weakestMemory() : undefined
  const adviceValue = advice ? Math.round(mem[advice.id] ?? 0) : 0
  const big = result?.prize.id === 'jackpot'
  const won = !!result && result.prize.id !== 'lost'

  return (
    <div className="text-center">
      <p className="text-sm text-slate-100">{t.intro}</p>
      <div className="relative mx-auto mt-3 h-64 w-64 sm:h-72 sm:w-72">
        <div aria-hidden="true" className="absolute -top-1 left-1/2 z-10 -translate-x-1/2 text-2xl text-past drop-shadow">▼</div>
        <motion.svg
          role="img"
          aria-label={t.wheelLabel}
          viewBox="-100 -100 200 200"
          className={`h-full w-full ${big && !off ? 'drop-shadow-[0_0_18px_rgba(255,200,87,0.9)]' : ''}`}
          animate={{ rotate: rot }}
          transition={off ? { duration: 0 } : { duration: SPIN_MS / 1000, ease: [0.15, 0.75, 0.2, 1] }}
        >
          {WEDGES.map((w, k) => {
            const a0 = k * seg
            const a1 = (k + 1) * seg
            const [x0, y0] = pt(a0, 96)
            const [x1, y1] = pt(a1, 96)
            const [ix, iy] = pt(a0 + seg / 2, 76)
            const [tx, ty] = pt(a0 + seg / 2, 54)
            const base = ((a0 + seg / 2) * 180) / Math.PI
            const deg = base > 90 && base < 270 ? base + 180 : base // keep the lower labels upright
            return (
              <g key={k}>
                <path d={`M0 0 L${x0} ${y0} A96 96 0 0 1 ${x1} ${y1} Z`} fill={w.color} fillOpacity={landedAt === k ? 0.85 : 0.45} stroke="#0b1020" strokeWidth="2" />
                <text x={ix} y={iy} fontSize="17" textAnchor="middle" dominantBaseline="middle" transform={`rotate(${deg} ${ix} ${iy})`}>
                  {w.icon}
                </text>
                <text
                  x={tx}
                  y={ty}
                  fontSize={w.id === 'jackpot' ? 8.5 : 10}
                  fontWeight="800"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="#fff"
                  stroke="#0b1020"
                  strokeWidth="2.2"
                  paintOrder="stroke"
                  transform={`rotate(${deg} ${tx} ${ty})`}
                >
                  {t.short[w.id]}
                </text>
              </g>
            )
          })}
          <circle r="13" fill="#0b1020" stroke="#ffc857" strokeWidth="3" />
        </motion.svg>
      </div>

      <p className="mt-2 text-sm font-semibold text-past">🪙 {t.bet(chips)}</p>

      <button
        type="button"
        data-primary
        disabled={spinning || chips < 1}
        onClick={spin}
        className="mt-2 w-full rounded-full bg-past px-5 py-2 font-semibold text-night hover:bg-white disabled:opacity-40"
      >
        🎡 {result ? t.again : t.spin} · 1 🪙
      </button>
      {chips < 1 && <p className="mt-1 text-xs text-slate-300">{t.noChips}</p>}

      <div role="status" aria-live="polite" className="mt-3 min-h-6 text-sm font-semibold text-white">
        {spinning ? t.spinning : ''}
        {result && !spinning && (
          <motion.div
            key={result.prize.id + result.to + (result.memory?.value ?? '')}
            initial={off ? false : won ? { scale: 0.6, opacity: 0 } : { x: 0, opacity: 0 }}
            animate={off ? undefined : won ? { scale: [0.6, 1.12, 1], opacity: 1 } : { x: [0, -8, 8, -5, 5, 0], opacity: 1 }}
            transition={{ duration: big ? 0.9 : 0.5 }}
            className={`relative overflow-hidden rounded-2xl border px-4 py-3 ${big ? 'border-past bg-past/20 py-6' : won ? 'border-emerald-300/60 bg-emerald-300/10' : 'border-slate-400/40 bg-white/5'}`}
          >
            {won && !off && <Confetti n={big ? 60 : 18} big={big} />}
            <p className={`${big ? 'font-display text-4xl text-past' : 'text-xl'} font-extrabold ${won ? '' : 'text-slate-300'}`}>
              <span aria-hidden="true">{result.prize.icon} </span>
              {won && <span className="sr-only">{t.youWon} : </span>}
              {t.names[result.prize.id]}
            </p>
            <p className="mt-1 font-normal text-slate-100">
              {result.prize.id === 'memory' && result.memory
                ? t.detail.memory(result.memory.year, result.memory.title, Math.round(result.memory.value))
                : (t.detail[result.prize.id] as string)}
            </p>
            <p className="mt-1 text-base">
              🪙 {t.chipsNow} : <CountUp from={result.from} to={result.to} off={off} />
              {result.to > result.from && <span className="ml-1 text-emerald-300">(+{result.to - result.from})</span>}
            </p>
            {result.prize.id === 'hint' && (
              <button type="button" onClick={openEcho} className="mt-2 rounded-full border border-white/40 px-4 py-1.5 text-sm font-semibold text-white hover:bg-white/10">
                💡 {t.askEcho}
              </button>
            )}
          </motion.div>
        )}
      </div>

      {advice && (
        <div className="mt-3 rounded-xl border border-white/20 p-3 text-left">
          <p className="text-sm text-slate-100">
            🔮 {t.advice(advice.year)} · <span className="text-slate-300">{advice.title[lang]}</span>
          </p>
          <p className="mt-0.5 text-xs text-slate-300">{adviceValue >= 100 ? t.reasonNew : t.reason(adviceValue)}</p>
          <button type="button" onClick={() => fly(advice.id)} className="mt-2 rounded-full border border-white/40 px-4 py-1.5 text-sm font-semibold text-white hover:bg-white/10">
            {t.adviceGo} →
          </button>
        </div>
      )}

      <section aria-label={t.prizesTitle} className="mt-3 text-left">
        <h4 className="text-xs font-semibold tracking-widest text-slate-300 uppercase">{t.prizesTitle}</h4>
        <ul className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs text-slate-200">
          {(['jackpot', 'double', 'plus3', 'hint', 'memory', 'lost'] as PrizeId[]).map((id) => (
            <li key={id}>
              <span aria-hidden="true">{WEDGES.find((w) => w.id === id)!.icon} </span>
              {t.names[id]}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
