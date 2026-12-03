/*
 * Soft ambient soundtrack, synthesised with the Web Audio API — no audio file
 * to download, nothing to license. Muted by default; started by a user click.
 */
let ctx: AudioContext | null = null
let master: GainNode | null = null
let enabled = false

function build() {
  const AC =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  ctx = new AC()
  master = ctx.createGain()
  master.gain.value = 0
  const lowpass = ctx.createBiquadFilter()
  lowpass.type = 'lowpass'
  lowpass.frequency.value = 800
  lowpass.connect(master).connect(ctx.destination)

  // A slow, open chord (Amaj9-ish); each voice breathes at its own pace
  const notes = [110, 164.81, 220, 277.18, 329.63, 493.88]
  notes.forEach((freq, i) => {
    const voice = ctx!.createGain()
    voice.gain.value = 0.035
    voice.connect(lowpass)
    for (const detune of [-7, 7]) {
      const osc = ctx!.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = freq
      osc.detune.value = detune
      osc.connect(voice)
      osc.start()
    }
    const lfo = ctx!.createOscillator()
    lfo.frequency.value = 0.04 + i * 0.017
    const depth = ctx!.createGain()
    depth.gain.value = 0.03
    lfo.connect(depth).connect(voice.gain)
    lfo.start()
  })
}

export function setAmbient(on: boolean) {
  enabled = on
  if (on) {
    if (!ctx) build()
    void ctx!.resume()
    master!.gain.setTargetAtTime(0.55, ctx!.currentTime, 0.8)
  } else if (ctx && master) {
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.4)
    window.setTimeout(() => {
      if (!enabled) void ctx?.suspend()
    }, 1500)
  }
}

/** Tiny glass chime when a memory is restored (only if sound is on). */
export function playChime() {
  if (!enabled || !ctx || !master) return
  const t = ctx.currentTime
  for (const [freq, delay] of [[784, 0], [1175, 0.09]] as const) {
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.value = freq
    g.gain.setValueAtTime(0, t + delay)
    g.gain.linearRampToValueAtTime(0.18, t + delay + 0.02)
    g.gain.exponentialRampToValueAtTime(0.001, t + delay + 1.3)
    osc.connect(g).connect(master)
    osc.start(t + delay)
    osc.stop(t + delay + 1.4)
  }
}

/** Distant hum (staircase, vault). Only audible if the visitor switched sound on. */
let hum: { gain: GainNode; oscs: OscillatorNode[] } | null = null
export function setHum(on: boolean) {
  if (on && enabled && ctx && master && !hum) {
    const gain = ctx.createGain()
    gain.gain.value = 0
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 260
    gain.connect(lp).connect(master)
    const oscs = [55, 82.4, 110.6].map((f, i) => {
      const o = ctx!.createOscillator()
      o.type = i === 0 ? 'sine' : 'triangle'
      o.frequency.value = f
      o.connect(gain)
      o.start()
      return o
    })
    gain.gain.setTargetAtTime(0.22, ctx.currentTime, 0.6)
    hum = { gain, oscs }
  } else if (!on && hum) {
    const h = hum
    hum = null
    if (ctx) h.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.4)
    window.setTimeout(() => h.oscs.forEach((o) => o.stop()), 1800)
  }
}

/** A short rising or falling sweep (doors, vault, portal). */
export function playSweep(up = true, seconds = 1.6) {
  if (!enabled || !ctx || !master) return
  const t = ctx.currentTime
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = 'sawtooth'
  const lo = 70
  const hi = 520
  osc.frequency.setValueAtTime(up ? lo : hi, t)
  osc.frequency.exponentialRampToValueAtTime(up ? hi : lo, t + seconds)
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 900
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(0.12, t + seconds * 0.3)
  g.gain.exponentialRampToValueAtTime(0.001, t + seconds)
  osc.connect(lp).connect(g).connect(master)
  osc.start(t)
  osc.stop(t + seconds + 0.1)
}
