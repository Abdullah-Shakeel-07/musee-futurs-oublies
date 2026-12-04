import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useActiveScene } from '../../hooks/useActiveScene'
import { useMotionOff } from '../../hooks/useMotionOff'
import { useT } from '../../i18n'
import { useEchoDirector } from '../../lib/echoDirector'
import { canOpenEcho, openEcho } from '../../lib/echoSignals'
import { useMuseumStore } from '../../store/useMuseumStore'
import { useUiStore } from '../../store/useUiStore'
import { EchoGlyph } from './EchoGlyph'

const inField = (e: KeyboardEvent) => {
  const el = e.target as HTMLElement | null
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)
}

/** The companion docked on the screen: click it (or press E) to talk. Its core pulses when it has something to say. */
export function EchoDevice() {
  const t = useT()
  const off = useMotionOff()
  const scene = useActiveScene()
  const view = useUiStore((s) => s.view)
  const pulse = useUiStore((s) => s.echoPulse)
  const bubble = useUiStore((s) => s.echoBubble)
  const [fresh] = useState(() => !useMuseumStore.getState().echoGreeted) // first time: it wakes up
  // ÉCHO is reachable from the home page too; it only speaks on its own once the visitor is inside
  const visible = scene === 'entrance' || scene === 'lobby' || scene === 'hall'
  useEchoDirector(scene === 'lobby' || scene === 'hall')

  // the bubble disappears by itself
  useEffect(() => {
    if (!bubble) return
    const id = window.setTimeout(() => useUiStore.setState({ echoBubble: null }), bubble.ms)
    return () => window.clearTimeout(id)
  }, [bubble])

  // keyboard shortcut
  useEffect(() => {
    if (!visible) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'e' || e.ctrlKey || e.metaKey || e.altKey || inField(e) || !canOpenEcho()) return
      e.preventDefault()
      openEcho()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [visible])

  if (!visible) return null
  const pos = view === '3d' ? 'top-[30%] right-3' : 'bottom-4 right-3'
  return (
    <div className={`fixed z-30 flex flex-col items-end gap-2 ${pos}`}>
      <AnimatePresence>
        {bubble && (
          <motion.p
            key={bubble.n}
            role="status"
            initial={{ opacity: 0, y: off ? 0 : 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: off ? 0 : 0.3 }}
            className="max-w-[min(70vw,16rem)] rounded-2xl rounded-br-sm border border-future/50 bg-night/90 px-3 py-2 text-sm text-slate-100 shadow-[0_0_20px_rgba(125,211,252,0.25)]"
          >
            <span className="font-semibold text-future">{t.echo.name} · </span>
            {bubble.text}
          </motion.p>
        )}
      </AnimatePresence>
      <motion.button
        type="button"
        onClick={openEcho}
        aria-keyshortcuts="E"
        aria-label={pulse ? `${t.echo.deviceLabel} — ${t.echo.deviceTalk}` : t.echo.deviceLabel}
        initial={fresh && !off ? { scale: 0.3, opacity: 0, rotate: -90 } : false}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{ duration: 0.9, type: 'spring' }}
        className="keep-round grid place-items-center rounded-full bg-night/70 p-1 shadow-[0_0_24px_rgba(125,211,252,0.4)] hover:shadow-[0_0_32px_rgba(125,211,252,0.8)]"
      >
        <EchoGlyph pulse={pulse} still={off} />
      </motion.button>
    </div>
  )
}
