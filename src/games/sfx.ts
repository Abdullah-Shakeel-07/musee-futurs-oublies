/*
 * Tiny Web Audio sound effects for the games (no audio files). They follow the global
 * sound toggle (the 🔊 button): nothing plays unless the visitor switched sound on.
 */
import { useUiStore } from '../store/useUiStore'

let ctx: AudioContext | null = null

function audio(): AudioContext | null {
  if (!useUiStore.getState().sound) return null
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/** One short note. `when` is a delay in seconds. */
export function tone(freq: number, dur = 0.1, type: OscillatorType = 'square', vol = 0.06, when = 0, slideTo?: number) {
  const a = audio()
  if (!a) return
  const t = a.currentTime + when
  const osc = a.createOscillator()
  const g = a.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(g).connect(a.destination)
  osc.start(t)
  osc.stop(t + dur + 0.02)
}

export const sfx = {
  paddle: () => tone(330, 0.06, 'square', 0.05),
  wall: () => tone(220, 0.04, 'square', 0.03),
  brick: (combo = 1) => tone(440 + combo * 70, 0.08, 'triangle', 0.07),
  dense: () => tone(180, 0.07, 'square', 0.05),
  power: () => [523, 659, 784].forEach((f, i) => tone(f, 0.12, 'triangle', 0.07, i * 0.07)),
  lose: () => tone(300, 0.5, 'sawtooth', 0.06, 0, 70),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.08, i * 0.12)),
  chip: () => {
    tone(1400, 0.05, 'triangle', 0.06)
    tone(1900, 0.07, 'triangle', 0.05, 0.05)
  },
  tick: () => tone(900, 0.025, 'square', 0.03),
  good: () => [660, 880].forEach((f, i) => tone(f, 0.15, 'triangle', 0.07, i * 0.1)),
  bad: () => tone(200, 0.3, 'sawtooth', 0.05, 0, 110),
  jackpot: () => {
    for (let i = 0; i < 10; i++) tone(520 + (i % 5) * 140, 0.14, 'triangle', 0.07, i * 0.09)
  },
}
