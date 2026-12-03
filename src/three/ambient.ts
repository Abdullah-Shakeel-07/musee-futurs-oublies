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
