import { useEffect, useRef } from 'react'
import { STRINGS } from '../i18n'
import { useMuseumStore } from '../store/useMuseumStore'
import { isModalOpen, useUiStore } from '../store/useUiStore'

const STUCK_MS = 60_000
const BUBBLE_GAP_MS = 120_000
const BUBBLE_MS = 5_000
const GREETING_MS = 9_000

const typing = () => {
  const el = document.activeElement as HTMLElement | null
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)
}

const say = (text: string, ms: number) =>
  useUiStore.setState((s) => ({ echoBubble: { text, ms, n: (s.echoBubble?.n ?? 0) + 1 } }))

/**
 * ÉCHO's discreet initiative (mounted while the device is visible):
 * the first greeting, a pulse after a discovery or when the visitor seems stuck, and at most one
 * short bubble every 2 minutes. Never while typing, in a dialog or during the tour; "Silence" mutes bubbles.
 */
export function useEchoDirector(visible: boolean) {
  const greeted = useMuseumStore((s) => s.echoGreeted)
  const found = useMuseumStore((s) => s.fragmentsFound.length)

  // first line, once
  useEffect(() => {
    if (!visible || greeted) return
    const id = window.setTimeout(() => {
      const lang = useMuseumStore.getState().language
      say(STRINGS[lang].echo.greeting, GREETING_MS)
      useMuseumStore.getState().setEchoGreeted(true)
    }, 900)
    return () => window.clearTimeout(id)
  }, [visible, greeted])

  // a new discovery: the core pulses (no popup)
  const lastFound = useRef(found)
  useEffect(() => {
    if (found > lastFound.current) useUiStore.setState({ echoPulse: true })
    lastFound.current = found
  }, [found])

  // stuck on the same activity for a minute, and a rare observation
  useEffect(() => {
    if (!visible) return
    let act: string | null = null
    let since = Date.now()
    let fired = false
    let lastBubble = Date.now()
    const id = window.setInterval(() => {
      const now = Date.now()
      const m = useMuseumStore.getState()
      if (m.currentActivity !== act) {
        act = m.currentActivity
        since = now
        fired = false
      } else if (act && !fired && now - since >= STUCK_MS) {
        fired = true
        useUiStore.setState({ echoPulse: true })
      }
      const u = useUiStore.getState()
      if (m.echoSilent || u.echoBubble || u.tourActive || isModalOpen(u) || u.echoOpen || typing() || now - lastBubble < BUBBLE_GAP_MS) return
      const obs = STRINGS[m.language].echo.obs
      say(obs[Math.floor(Math.random() * obs.length)], BUBBLE_MS)
      lastBubble = now
    }, 5_000)
    return () => window.clearInterval(id)
  }, [visible])
}
