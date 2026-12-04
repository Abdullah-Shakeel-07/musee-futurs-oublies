/*
 * Challenge: CASSE-SITE — "Casse-site", a web brick-breaker.
 * Fog bricks cover a heavily faded 2046 exhibit; each broken brick reveals part of it.
 * Two short levels. Losing all lives only restarts the level. "Skip" always gives the fragment.
 *
 * Fills the Wall station's dialog. Calls `onWin()` once, when the second image is revealed (or on skip).
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { EXHIBITS } from '../data/exhibits'
import { useMotionOff } from '../hooks/useMotionOff'
import { echoWrongAnswer } from '../lib/echoSignals'
import { inField } from '../lib/keys'
import { useMuseumStore } from '../store/useMuseumStore'
import { sfx } from './sfx'
import type { GameProps } from './types'

const W = 360
const H = 440
const BALL_R = 6
const PADDLE_Y = H - 26
const PADDLE_H = 10
const BASE_PADDLE_W = 68
const BASE_SPEED = 300
const LIVES = 3
const TOP = 36

type Kind = 'n' | 'd' | 'g' | 'o' // normal, dense, glitch (drifts), golden (drops a power-up)
type PowerId = 'crispr' | 'webb' | 'lhc' | 'paris'

interface Brick {
  x: number
  y: number
  w: number
  h: number
  kind: Kind
  hp: number
  /** drifting phase for glitch bricks */
  ph: number
  gone: boolean
}
interface Ball { x: number; y: number; vx: number; vy: number }
interface Capsule { x: number; y: number; id: PowerId }
interface Spark { x: number; y: number; vx: number; vy: number; life: number; color: string }

const POWERS: Record<PowerId, { color: string; fr: string; en: string; effect: { fr: string; en: string } }> = {
  crispr: { color: '#4ee08f', fr: 'CRISPR', en: 'CRISPR', effect: { fr: 'Balle triple', en: 'Triple ball' } },
  webb: { color: '#c4b5fd', fr: 'James Webb', en: 'James Webb', effect: { fr: 'Raquette large', en: 'Wide paddle' } },
  lhc: { color: '#ff6b9a', fr: 'LHC', en: 'LHC', effect: { fr: 'Balle perçante', en: 'Piercing ball' } },
  paris: { color: '#7dd3fc', fr: 'Paris 2015', en: 'Paris 2015', effect: { fr: 'Balle ralentie', en: 'Slowed ball' } },
}
const POWER_IDS = Object.keys(POWERS) as PowerId[]

// '.' empty · n normal · d dense · g glitch · o golden
const LEVELS: string[][] = [
  ['.nnnnnn.', 'nnodnonn', 'ngnnnngn', '.nnnnnn.'],
  ['nnnnnnnn', 'ndnodndn', 'ngnnnngn', 'dnnondnn', '.nnnnnn.'],
]

const TEXT = {
  fr: {
    intro: 'Un souvenir du futur est caché derrière la brume. Brise les briques pour le révéler.',
    level: (n: number) => `Niveau ${n}/2`,
    score: 'Score',
    lives: 'Vies',
    combo: 'Combo',
    start: 'Appuie sur Espace ou touche l’écran pour lancer la balle.',
    pause: 'Pause',
    resume: 'Reprendre',
    paused: 'En pause',
    skip: 'Passer (recevoir le souvenir)',
    restart: 'Les vies sont épuisées : le niveau recommence, sans pénalité.',
    nextLevel: 'Niveau 2 : un autre souvenir se cache derrière la brume.',
    revealed: 'Souvenir révélé !',
    again: 'Rejouer',
    aria: (bricks: number, lives: number, level: number) => `Niveau ${level} sur 2, ${bricks} briques restantes, ${lives} vies.`,
    canvasLabel: 'Casse-briques : déplace la raquette avec la souris, le doigt ou les flèches, Espace lance la balle.',
    power: 'Bonus',
    controls: 'Souris / doigt / ← → · Espace : lancer · P : pause',
    done: 'Déjà retrouvé. Tu peux rejouer pour le plaisir.',
  },
  en: {
    intro: 'A memory of the future hides behind the fog. Break the bricks to reveal it.',
    level: (n: number) => `Level ${n}/2`,
    score: 'Score',
    lives: 'Lives',
    combo: 'Combo',
    start: 'Press Space or tap the screen to launch the ball.',
    pause: 'Pause',
    resume: 'Resume',
    paused: 'Paused',
    skip: 'Skip (get the memory)',
    restart: 'Out of lives: the level restarts, no penalty.',
    nextLevel: 'Level 2: another memory hides behind the fog.',
    revealed: 'Memory revealed!',
    again: 'Play again',
    aria: (bricks: number, lives: number, level: number) => `Level ${level} of 2, ${bricks} bricks left, ${lives} lives.`,
    canvasLabel: 'Brick breaker: move the paddle with the mouse, your finger or the arrow keys, Space launches the ball.',
    power: 'Power-up',
    controls: 'Mouse / touch / ← → · Space: launch · P: pause',
    done: 'Already found. Replay just for fun.',
  },
}

const futureExhibits = EXHIBITS.filter((e) => e.era === 'future')

/** The heavily faded 2046 picture hidden under the fog: a big glyph, a year and a title (drawn, no asset). */
function makeImage(level: number, lang: 'fr' | 'en'): HTMLCanvasElement {
  const ex = futureExhibits[futureExhibits.length - 1 - level] ?? futureExhibits[0]
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  const grad = g.createLinearGradient(0, 0, W, H)
  grad.addColorStop(0, '#13204a')
  grad.addColorStop(1, '#3b1f5e')
  g.fillStyle = grad
  g.fillRect(0, 0, W, H)
  g.strokeStyle = 'rgba(125,211,252,0.18)'
  for (let x = 0; x < W; x += 24) {
    g.beginPath()
    g.moveTo(x, 0)
    g.lineTo(x, H)
    g.stroke()
  }
  for (let y = 0; y < H; y += 24) {
    g.beginPath()
    g.moveTo(0, y)
    g.lineTo(W, y)
    g.stroke()
  }
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = '150px serif'
  g.fillText(ex.icon, W / 2, 150)
  g.fillStyle = '#7dd3fc'
  g.font = '700 30px system-ui, sans-serif'
  g.fillText(String(ex.year), W / 2, 250)
  g.fillStyle = '#ffffff'
  g.font = '600 17px system-ui, sans-serif'
  const words = ex.title[lang].split(' ')
  let line = ''
  let y = 285
  for (const w of words) {
    if (g.measureText(line + w).width > W - 60) {
      g.fillText(line.trim(), W / 2, y)
      line = ''
      y += 22
    }
    line += w + ' '
  }
  g.fillText(line.trim(), W / 2, y)
  return c
}

function buildBricks(level: number): Brick[] {
  const rows = LEVELS[level]
  const cols = rows[0].length
  const bw = (W - 16) / cols
  const bh = 26
  const out: Brick[] = []
  rows.forEach((row, r) =>
    [...row].forEach((ch, c) => {
      if (ch === '.') return
      const kind = ch as Kind
      out.push({ x: 8 + c * bw, y: TOP + r * (bh + 2), w: bw - 2, h: bh, kind, hp: kind === 'd' ? 2 : 1, ph: Math.random() * 6.28, gone: false })
    }),
  )
  return out
}

interface Game {
  level: number
  bricks: Brick[]
  balls: Ball[]
  capsules: Capsule[]
  sparks: Spark[]
  paddleX: number
  paddleW: number
  stuck: boolean
  lives: number
  score: number
  combo: number
  shake: number
  effects: { webb: number; lhc: number; paris: number }
  keys: { left: boolean; right: boolean }
  paused: boolean
  over: boolean
  /** 0 = covered … 1 = fully revealed (end-of-level fade) */
  reveal: number
  revealing: boolean
  image: HTMLCanvasElement
  total: number
  message: string
}

export function WallGame({ onWin, won, lang }: GameProps) {
  const t = TEXT[lang]
  const off = useMotionOff()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const game = useRef<Game | null>(null)
  const offRef = useRef(off)
  const langRef = useRef(lang)
  const winRef = useRef(onWin)
  useEffect(() => {
    offRef.current = off
    langRef.current = lang
    winRef.current = onWin
  })
  const [hud, setHud] = useState({ level: 1, score: 0, lives: LIVES, combo: 1, bricks: 0, paused: false, stuck: true, message: '', finished: false, power: '' })
  const [sr, setSr] = useState('')

  const startLevel = useCallback((level: number, keepScore = false) => {
    const prev = game.current
    const bricks = buildBricks(level)
    game.current = {
      level,
      bricks,
      balls: [],
      capsules: [],
      sparks: [],
      paddleX: W / 2,
      paddleW: BASE_PADDLE_W,
      stuck: true,
      lives: LIVES,
      score: keepScore && prev ? prev.score : 0,
      combo: 1,
      shake: 0,
      effects: { webb: 0, lhc: 0, paris: 0 },
      keys: { left: false, right: false },
      paused: false,
      over: false,
      reveal: 0,
      revealing: false,
      image: makeImage(level, langRef.current),
      total: bricks.length,
      message: '',
    }
  }, [])

  useEffect(() => {
    startLevel(0)
  }, [startLevel])

  // keep the picture in the right language
  useEffect(() => {
    const g = game.current
    if (g) g.image = makeImage(g.level, lang)
  }, [lang])

  const launch = useCallback(() => {
    const g = game.current
    if (!g || g.paused || g.over || g.revealing) return
    if (g.stuck) {
      g.stuck = false
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 0.5
      g.balls = [{ x: g.paddleX, y: PADDLE_Y - BALL_R - 1, vx: Math.cos(a) * BASE_SPEED, vy: Math.sin(a) * BASE_SPEED }]
      g.message = ''
    }
  }, [])

  const togglePause = useCallback(() => {
    const g = game.current
    if (!g || g.over) return
    g.paused = !g.paused
  }, [])

  // the game loop
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = W * dpr
    canvas.height = H * dpr
    let raf = 0
    let last = performance.now()
    let hudTimer = 0
    let srBricks = -1

    const spark = (x: number, y: number, color: string, n = 8) => {
      const g = game.current!
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.28
        const v = 40 + Math.random() * 140
        g.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.4, color })
      }
    }
    const shake = (v: number) => {
      if (!offRef.current) game.current!.shake = Math.max(game.current!.shake, v)
    }

    const hitBrick = (b: Brick, ball: Ball | null) => {
      const g = game.current!
      const pierce = g.effects.lhc > 0
      b.hp -= pierce ? 9 : 1
      if (b.hp > 0) {
        sfx.dense()
        spark(b.x + b.w / 2, b.y + b.h / 2, '#9ca3af', 4)
        g.score += 5
        return
      }
      b.gone = true
      g.combo = Math.min(5, g.combo + 1)
      g.score += 10 * g.combo
      sfx.brick(g.combo)
      shake(b.kind === 'o' ? 4 : 2)
      spark(b.x + b.w / 2, b.y + b.h / 2, b.kind === 'o' ? '#ffc857' : b.kind === 'g' ? '#ff6b9a' : '#7dd3fc', b.kind === 'o' ? 16 : 9)
      if (b.kind === 'o') g.capsules.push({ x: b.x + b.w / 2, y: b.y + b.h / 2, id: POWER_IDS[Math.floor(Math.random() * POWER_IDS.length)] })
      // memory chips for broken bricks (a few per visit, never more)
      const m = useMuseumStore.getState()
      const broken = (g.total - g.bricks.filter((x) => !x.gone).length)
      if (broken > 0 && broken % 10 === 0 && !m.done[`wallchip:${g.level}:${broken}`]) {
        const claimed = Object.keys(m.done).filter((k) => k.startsWith('wallchip:')).length
        m.markDone(`wallchip:${g.level}:${broken}`)
        if (claimed < 4) m.earnChips(1)
      }
      void ball
    }

    const applyPower = (id: PowerId) => {
      const g = game.current!
      sfx.power()
      setSr(`${TEXT[langRef.current].power}: ${POWERS[id][langRef.current]} — ${POWERS[id].effect[langRef.current]}`)
      setHud((h) => ({ ...h, power: `${POWERS[id][langRef.current]} · ${POWERS[id].effect[langRef.current]}` }))
      if (id === 'crispr') {
        const base = g.balls[0]
        if (base) {
          const sp = Math.hypot(base.vx, base.vy)
          for (const da of [-0.5, 0.5]) {
            const a = Math.atan2(base.vy, base.vx) + da
            g.balls.push({ x: base.x, y: base.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp })
          }
        }
      } else if (id === 'webb') g.effects.webb = 12
      else if (id === 'lhc') g.effects.lhc = 8
      else g.effects.paris = 10
    }

    const loseLife = () => {
      const g = game.current!
      g.lives -= 1
      g.combo = 1
      sfx.lose()
      shake(7)
      echoWrongAnswer('wall')
      if (g.lives <= 0) {
        g.message = TEXT[langRef.current].restart
        setSr(g.message)
        const lv = g.level
        window.setTimeout(() => startLevel(lv, true), 1400)
        g.over = true
      } else {
        g.stuck = true
        g.balls = []
        g.effects = { webb: 0, lhc: 0, paris: 0 }
      }
    }

    const finishLevel = () => {
      const g = game.current!
      g.revealing = true
      g.balls = []
      g.capsules = []
      sfx.win()
      const lv = g.level
      if (lv === 0) {
        g.message = TEXT[langRef.current].nextLevel
        setSr(g.message)
      } else {
        g.message = TEXT[langRef.current].revealed
        setSr(g.message)
      }
    }

    const step = (dt: number) => {
      const g = game.current!
      // paddle by keyboard
      const kv = (g.keys.right ? 1 : 0) - (g.keys.left ? 1 : 0)
      if (kv) g.paddleX = Math.max(g.paddleW / 2, Math.min(W - g.paddleW / 2, g.paddleX + kv * 420 * dt))
      const wantW = g.effects.webb > 0 ? BASE_PADDLE_W * 1.6 : BASE_PADDLE_W
      g.paddleW += (wantW - g.paddleW) * Math.min(1, dt * 10)
      for (const k of ['webb', 'lhc', 'paris'] as const) g.effects[k] = Math.max(0, g.effects[k] - dt)

      // glitch bricks drift
      for (const b of g.bricks) if (!b.gone && b.kind === 'g') b.ph += dt * 2

      if (g.stuck) for (const b of g.balls) b.x = g.paddleX

      const slow = g.effects.paris > 0 ? 0.6 : 1
      for (const ball of g.balls) {
        // sub-steps so a fast ball never tunnels through a brick
        const speed = Math.hypot(ball.vx, ball.vy) * slow
        const n = Math.max(1, Math.ceil((speed * dt) / 4))
        const h = dt / n
        for (let i = 0; i < n; i++) {
          ball.x += ball.vx * slow * h
          ball.y += ball.vy * slow * h
          if (ball.x < BALL_R) { ball.x = BALL_R; ball.vx = Math.abs(ball.vx); sfx.wall() }
          if (ball.x > W - BALL_R) { ball.x = W - BALL_R; ball.vx = -Math.abs(ball.vx); sfx.wall() }
          if (ball.y < BALL_R) { ball.y = BALL_R; ball.vy = Math.abs(ball.vy); sfx.wall() }
          // paddle
          if (ball.vy > 0 && ball.y + BALL_R >= PADDLE_Y && ball.y - BALL_R <= PADDLE_Y + PADDLE_H && Math.abs(ball.x - g.paddleX) <= g.paddleW / 2 + BALL_R) {
            const rel = (ball.x - g.paddleX) / (g.paddleW / 2)
            const sp = Math.min(560, Math.hypot(ball.vx, ball.vy) * 1.02)
            const a = -Math.PI / 2 + rel * 1.0
            ball.vx = Math.cos(a) * sp
            ball.vy = Math.sin(a) * sp
            ball.y = PADDLE_Y - BALL_R
            g.combo = 1
            sfx.paddle()
          }
          // bricks
          for (const b of g.bricks) {
            if (b.gone) continue
            const bx = b.kind === 'g' ? b.x + Math.sin(b.ph) * 10 : b.x
            const cx = Math.max(bx, Math.min(ball.x, bx + b.w))
            const cy = Math.max(b.y, Math.min(ball.y, b.y + b.h))
            const dx = ball.x - cx
            const dy = ball.y - cy
            if (dx * dx + dy * dy <= BALL_R * BALL_R) {
              const pierce = g.effects.lhc > 0
              hitBrick(b, ball)
              if (!pierce || !b.gone) {
                if (Math.abs(dx) > Math.abs(dy)) ball.vx = dx > 0 ? Math.abs(ball.vx) : -Math.abs(ball.vx)
                else ball.vy = dy > 0 ? Math.abs(ball.vy) : -Math.abs(ball.vy)
              }
              if (!pierce) break
            }
          }
        }
      }
      g.balls = g.balls.filter((b) => b.y < H + 20)
      if (!g.stuck && !g.over && !g.revealing && g.balls.length === 0) loseLife()

      // capsules
      for (const c of g.capsules) {
        c.y += 110 * dt
        if (c.y >= PADDLE_Y - 8 && c.y <= PADDLE_Y + PADDLE_H + 8 && Math.abs(c.x - g.paddleX) <= g.paddleW / 2 + 12) {
          c.y = H + 100
          applyPower(c.id)
        }
      }
      g.capsules = g.capsules.filter((c) => c.y < H + 20)

      for (const p of g.sparks) {
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.vy += 220 * dt
        p.life -= dt
      }
      g.sparks = g.sparks.filter((p) => p.life > 0)
      g.shake = Math.max(0, g.shake - dt * 22)

      const left = g.bricks.filter((b) => !b.gone).length
      if (left === 0 && !g.revealing && !g.over) finishLevel()
      if (g.revealing) {
        g.reveal = Math.min(1, g.reveal + dt / (offRef.current ? 0.01 : 1.1))
        if (g.reveal >= 1) {
          g.revealing = false
          if (g.level === 0) {
            startLevel(1, true)
            game.current!.message = TEXT[langRef.current].nextLevel
          } else {
            g.over = true
            setHud((h) => ({ ...h, finished: true }))
            winRef.current()
          }
        }
      }
      if (left !== srBricks && (left === 0 || left % 10 === 0 || srBricks === -1)) {
        srBricks = left
        setSr(TEXT[langRef.current].aria(left, g.lives, g.level + 1))
      }
    }

    const draw = () => {
      const g = game.current!
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)
      ctx.save()
      if (g.shake > 0) ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake)
      // the hidden picture: very faded until the level is won
      ctx.fillStyle = '#050816'
      ctx.fillRect(0, 0, W, H)
      ctx.globalAlpha = 0.28 + 0.72 * g.reveal
      ctx.drawImage(g.image, 0, 0, W, H)
      ctx.globalAlpha = 1
      // fog bricks
      for (const b of g.bricks) {
        if (b.gone) continue
        const bx = b.kind === 'g' ? b.x + Math.sin(b.ph) * 10 : b.x
        const col = b.kind === 'o' ? '#ffc857' : b.kind === 'd' ? (b.hp === 2 ? '#64748b' : '#94a3b8') : b.kind === 'g' ? '#ff6b9a' : '#1e2a4a'
        ctx.globalAlpha = 0.97
        ctx.fillStyle = col
        ctx.fillRect(bx, b.y, b.w, b.h)
        ctx.globalAlpha = 1
        ctx.strokeStyle = b.kind === 'o' ? '#fff3c4' : 'rgba(125,211,252,0.45)'
        ctx.strokeRect(bx + 0.5, b.y + 0.5, b.w - 1, b.h - 1)
        if (b.kind === 'g' && !offRef.current && Math.random() < 0.04) {
          ctx.fillStyle = 'rgba(125,211,252,0.7)'
          ctx.fillRect(bx, b.y + Math.random() * b.h, b.w, 2)
        }
      }
      // capsules
      ctx.textAlign = 'center'
      ctx.font = '600 11px system-ui, sans-serif'
      for (const c of g.capsules) {
        ctx.fillStyle = POWERS[c.id].color
        ctx.beginPath()
        ctx.roundRect(c.x - 26, c.y - 9, 52, 18, 9)
        ctx.fill()
        ctx.fillStyle = '#050816'
        ctx.fillText(POWERS[c.id][langRef.current], c.x, c.y + 4)
      }
      // paddle
      ctx.fillStyle = g.effects.webb > 0 ? '#c4b5fd' : '#7dd3fc'
      ctx.shadowColor = '#7dd3fc'
      ctx.shadowBlur = 12
      ctx.beginPath()
      ctx.roundRect(g.paddleX - g.paddleW / 2, PADDLE_Y, g.paddleW, PADDLE_H, 5)
      ctx.fill()
      // balls
      ctx.fillStyle = g.effects.lhc > 0 ? '#ff6b9a' : '#ffffff'
      ctx.shadowColor = g.effects.lhc > 0 ? '#ff6b9a' : '#ffffff'
      const showBalls = g.stuck && !g.over ? [{ x: g.paddleX, y: PADDLE_Y - BALL_R - 1, vx: 0, vy: 0 }] : g.balls
      for (const b of showBalls) {
        ctx.beginPath()
        ctx.arc(b.x, b.y, BALL_R, 0, 6.283)
        ctx.fill()
      }
      ctx.shadowBlur = 0
      // particles
      for (const p of g.sparks) {
        ctx.globalAlpha = Math.max(0, p.life * 1.6)
        ctx.fillStyle = p.color
        ctx.fillRect(p.x, p.y, 3, 3)
      }
      ctx.globalAlpha = 1
      // message
      if (g.message) {
        ctx.fillStyle = 'rgba(5,8,22,0.8)'
        ctx.fillRect(10, H / 2 - 24, W - 20, 48)
        ctx.fillStyle = '#fff'
        ctx.font = '600 14px system-ui, sans-serif'
        ctx.fillText(g.message, W / 2, H / 2 + 5, W - 30)
      }
      if (g.paused) {
        ctx.fillStyle = 'rgba(5,8,22,0.7)'
        ctx.fillRect(0, 0, W, H)
        ctx.fillStyle = '#fff'
        ctx.font = '700 22px system-ui, sans-serif'
        ctx.fillText(TEXT[langRef.current].paused, W / 2, H / 2)
      }
      ctx.restore()
    }

    const frame = (now: number) => {
      const g = game.current
      const dt = Math.min(0.033, (now - last) / 1000)
      last = now
      if (g) {
        if (!g.paused) step(dt)
        draw()
        hudTimer += dt
        if (hudTimer > 0.12) {
          hudTimer = 0
          setHud((h) => {
            const bricks = g.bricks.filter((b) => !b.gone).length
            return h.level === g.level + 1 && h.score === g.score && h.lives === g.lives && h.combo === g.combo && h.bricks === bricks && h.paused === g.paused && h.stuck === g.stuck && h.message === g.message
              ? h
              : { ...h, level: g.level + 1, score: g.score, lives: g.lives, combo: g.combo, bricks, paused: g.paused, stuck: g.stuck, message: g.message }
          })
        }
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [startLevel])

  // controls: pointer (mouse + touch) and keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const g = game.current
      if (!g) return
      const tag = (e.target as HTMLElement).tagName
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const side = e.key === 'ArrowLeft' ? 'left' : 'right'
        if (e.type === 'keyup') {
          g.keys[side] = false // always release, wherever the focus is now
          return
        }
        if (inField(e) || e.ctrlKey || e.metaKey || e.altKey) return
        g.keys[side] = true
        e.preventDefault()
      } else if (inField(e)) {
        return // typing in a field or in ÉCHO: Space and P are letters, not game keys
      } else if (e.code === 'Space' && tag !== 'BUTTON') {
        e.preventDefault()
        if (e.type === 'keydown') launch()
      } else if ((e.key === 'p' || e.key === 'P') && e.type === 'keydown') togglePause()
    }
    const clear = () => {
      if (game.current) game.current.keys = { left: false, right: false }
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKey)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKey)
      window.removeEventListener('blur', clear)
    }
  }, [launch, togglePause])

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = game.current
    if (!g || g.paused) return
    const r = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * W
    g.paddleX = Math.max(g.paddleW / 2, Math.min(W - g.paddleW / 2, x))
  }

  const btn = 'rounded-full border border-white/40 px-3 py-1 text-sm font-semibold text-white hover:bg-white/10'
  return (
    <div>
      <p className="text-sm text-slate-100">{t.intro}</p>
      {won && <p className="mt-1 text-xs text-emerald-300">{t.done}</p>}
      <p aria-hidden="true" className="mt-2 flex flex-wrap items-center justify-between gap-x-3 text-xs text-slate-200">
        <span className="font-semibold text-future">{t.level(hud.level)}</span>
        <span>{t.score} {hud.score}</span>
        <span>{t.lives} {'♥'.repeat(Math.max(0, hud.lives))}</span>
        <span>{t.combo} ×{hud.combo}</span>
      </p>
      <div className="relative mt-2">
        <canvas
          ref={canvasRef}
          data-primary
          tabIndex={0}
          role="img"
          aria-label={t.canvasLabel}
          onPointerMove={onPointer}
          onPointerDown={(e) => {
            onPointer(e)
            launch()
          }}
          className="aspect-[360/440] w-full touch-none rounded-xl border border-future/40 bg-black"
        />
      </div>
      <p aria-hidden="true" className="mt-1 min-h-4 text-xs text-slate-300">
        {hud.stuck ? t.start : hud.power || t.controls}
      </p>
      <p className="sr-only" role="status" aria-live="polite">
        {sr}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" className={btn} onClick={togglePause}>
          {hud.paused ? `▶ ${t.resume}` : `⏸ ${t.pause}`}
        </button>
        {!won && (
          <button type="button" className={btn} onClick={() => winRef.current()}>
            ⏭ {t.skip}
          </button>
        )}
        {hud.finished && (
          <button
            type="button"
            className={btn}
            onClick={() => {
              setHud((h) => ({ ...h, finished: false }))
              startLevel(0)
            }}
          >
            ↺ {t.again}
          </button>
        )}
      </div>
    </div>
  )
}
