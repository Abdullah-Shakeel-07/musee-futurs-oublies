/*
 * Guided tour engine — one async runner that drives BOTH views.
 *   3D: the camera flies frame to frame, the card opens, the exhibit is read aloud.
 *   2D: the page scrolls to each card, focuses it and reads it aloud.
 * State lives in the zustand UI store so every component can react to it.
 * Each exhibit read during the tour counts as "Listen" (+25).
 */
import { EXHIBITS } from '../data/exhibits'
import { STRINGS } from '../i18n'
import { useMuseumStore } from '../store/useMuseumStore'
import { isModalOpen, useUiStore } from '../store/useUiStore'
import { NOW_YEAR, yearToZ } from '../three/layout'
import { clearFocus, flyToExhibit, nav, railTo, skipIntro } from '../three/nav'
import { scrollToElement } from './navigate'

export const LISTEN_REWARD = 25

let token = 0 // bumped on start/stop: cancels any running tour
let skip = false // "Next": cut the current step short

const ui = () => useUiStore.getState()
const museum = () => useMuseumStore.getState()
const alive = (tk: number) => tk === token && ui().tourActive
const lang = () => museum().language
const t = () => STRINGS[lang()]
const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window

/** Waits `ms` of un-paused time. Resolves early on Next / Stop. */
function sleep(ms: number, tk: number): Promise<void> {
  return new Promise((resolve) => {
    let elapsed = 0
    const id = window.setInterval(() => {
      if (!alive(tk) || skip) {
        window.clearInterval(id)
        resolve()
        return
      }
      if (!ui().tourPaused) elapsed += 80
      if (elapsed >= ms) {
        window.clearInterval(id)
        resolve()
      }
    }, 80)
  })
}

/** Waits until cond() is true (or `ms` ran out, or Next / Stop). */
function until(cond: () => boolean, ms: number, tk: number): Promise<void> {
  return new Promise((resolve) => {
    let elapsed = 0
    const id = window.setInterval(() => {
      elapsed += 80
      if (!alive(tk) || skip || cond() || elapsed >= ms) {
        window.clearInterval(id)
        resolve()
      }
    }, 80)
  })
}

function speakOnce(text: string, tk: number): Promise<'ended' | 'interrupted'> {
  return new Promise((resolve) => {
    const synth = window.speechSynthesis
    synth.cancel()
    const u = new SpeechSynthesisUtterance(text)
    const code = lang() === 'fr' ? 'fr-FR' : 'en-US'
    u.lang = code
    const voice = synth.getVoices().find((v) => v.lang === code)
    if (voice) u.voice = voice

    let finished = false
    const finish = (r: 'ended' | 'interrupted') => {
      if (finished) return
      finished = true
      window.clearInterval(timer)
      resolve(r)
    }
    const interrupted = () => !alive(tk) || skip || ui().tourPaused
    u.onend = () => finish(interrupted() ? 'interrupted' : 'ended')
    u.onerror = () => finish(interrupted() ? 'interrupted' : 'ended')

    // Safety net: some browsers never fire `end`
    const limit = 9000 + text.length * 120
    let elapsed = 0
    const timer = window.setInterval(() => {
      if (!alive(tk) || skip) {
        synth.cancel()
        finish('interrupted')
      } else if (!ui().tourPaused && (elapsed += 100) > limit) {
        synth.cancel()
        finish('ended')
      }
    }, 100)
    synth.speak(u)
  })
}

/** Reads text aloud; pausing stops the voice and resuming replays the exhibit. */
async function readAloud(text: string, tk: number) {
  if (!canSpeak()) {
    await sleep(3000 + text.length * 55, tk) // no voice: leave time to read
    return
  }
  while (alive(tk) && !skip) {
    while (ui().tourPaused && alive(tk) && !skip) await sleep(100, tk)
    if (!alive(tk) || skip) return
    if ((await speakOnce(text, tk)) === 'ended') return
  }
}

async function portalMoment(tk: number) {
  const message = t().enteringFuture
  ui().setOpenId(null)
  if (ui().view === '3d') {
    nav.settled = false
    railTo(yearToZ(NOW_YEAR) - 1.4) // the camera passes through the portal
    await sleep(250, tk)
    await until(() => nav.settled, 7000, tk)
  } else {
    scrollToElement('now-marker')
    await sleep(900, tk)
  }
  if (!alive(tk)) return
  useUiStore.setState((s) => ({ portalPulse: s.portalPulse + 1 }))
  ui().announce(message)
  await sleep(500, tk)
  await readAloud(message, tk)
  await sleep(500, tk)
}

async function visit(id: string, tk: number) {
  const exhibit = [...EXHIBITS, ...museum().donated].find((e) => e.id === id)
  if (!exhibit) return

  if (ui().view === '3d') {
    ui().setOpenId(null)
    nav.settled = false
    flyToExhibit(id)
    await sleep(250, tk)
    await until(() => nav.settled, 7000, tk)
    if (!alive(tk) || skip) return
    ui().setOpenId(id)
  } else {
    scrollToElement(`exhibit-${id}`)
    await sleep(1000, tk)
    if (!alive(tk) || skip) return
  }
  ui().setHighlight(id)

  const gained = museum().claimReward(`listen:${id}`, id, LISTEN_REWARD)
  if (gained > 0) ui().announce(`${t().gained(gained)} — ${exhibit.title[lang()]}`)

  await sleep(700, tk)
  await readAloud(`${exhibit.title[lang()]}. ${exhibit.text[lang()]}`, tk)
  await sleep(800, tk)
  ui().setHighlight(null)
}

async function run(tk: number, ids: string[]) {
  if (ui().view === '3d') {
    skipIntro()
    await until(() => nav.introDone, 5000, tk)
  }
  const all = [...EXHIBITS, ...museum().donated]
  let crossed = false
  for (let i = 0; i < ids.length && alive(tk); i++) {
    skip = false
    useUiStore.setState({ tourIndex: i, tourId: ids[i] })
    const era = all.find((e) => e.id === ids[i])?.era
    if (era === 'future' && !crossed) {
      crossed = true
      await portalMoment(tk)
      skip = false
      if (!alive(tk)) break
    }
    await visit(ids[i], tk)
  }
  if (alive(tk)) finishTour()
}

export function startTour() {
  if (ui().tourActive) return
  const { filter } = ui()
  const ids = [...EXHIBITS, ...museum().donated]
    .filter((e) => filter === 'all' || e.room === filter)
    .sort((a, b) => a.year - b.year || a.id.localeCompare(b.id))
    .map((e) => e.id)
  if (!ids.length) {
    ui().announce(t().tourEmpty)
    return
  }
  token++
  skip = false
  useUiStore.setState({
    tourActive: true,
    tourPaused: false,
    tourIndex: 0,
    tourTotal: ids.length,
    tourId: ids[0],
    openId: null,
  })
  void run(token, ids)
}

function reset() {
  token++
  skip = false
  if (canSpeak()) window.speechSynthesis.cancel()
  useUiStore.setState({ tourActive: false, tourPaused: false, tourId: null, highlightId: null })
  ui().setOpenId(null)
  clearFocus()
}

export function stopTour() {
  if (ui().tourActive) reset()
}

function finishTour() {
  reset()
  ui().announce(t().tourDone)
}

export function pauseTour() {
  if (!ui().tourActive) return
  useUiStore.setState({ tourPaused: true })
  if (canSpeak()) window.speechSynthesis.cancel()
}

export function resumeTour() {
  useUiStore.setState({ tourPaused: false })
}

export function nextTour() {
  if (!ui().tourActive) return
  useUiStore.setState({ tourPaused: false })
  skip = true
}

if (typeof window !== 'undefined') {
  // Esc stops the tour
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && ui().tourActive && !isModalOpen(ui()) && !ui().echoOpen) stopTour()
  })
  useUiStore.subscribe((s, prev) => {
    if (s.view !== prev.view) stopTour() // the two views cannot be toured at once
    if ((isModalOpen(s) && !isModalOpen(prev)) || (s.echoOpen && !prev.echoOpen)) pauseTour() // don't talk over a dialog or ÉCHO
  })
}
