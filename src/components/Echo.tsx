import { useEffect, useRef, useState } from 'react'
import { Typewriter } from './Typewriter'
import { AnimatePresence, motion } from 'framer-motion'
import { ASK, ECHO_NAME } from '../data/story'
import { useActiveScene } from '../hooks/useActiveScene'
import { useMotionOff } from '../hooks/useMotionOff'
import { useT } from '../i18n'
import { askEcho, echoSay, sayLines, type AskKind } from '../lib/echo'
import { useExitOpen } from '../lib/progress'
import { useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'

const HOLD_MS = 2600 // how long a finished line stays before the next one
const IDLE_MS = 60_000
const asks = Object.keys(ASK) as AskKind[]

/** Écho speaks on its own at story moments and nudges when the visitor idles in the hall. */
function useEchoDirector(scene: string) {
  const exitOpen = useExitOpen()
  const missions = useMuseumStore((s) => s.missions)
  const panel = useUiStore((s) => s.panel)
  const nudges = useRef(0)

  useEffect(() => {
    if (scene === 'lobby') echoSay('lobby')
    else if (scene === 'hall') echoSay('hall')
    else if (scene === 'archive') echoSay('archive')
  }, [scene])

  useEffect(() => {
    if (scene !== 'hall' || exitOpen || nudges.current >= 3) return
    const id = window.setTimeout(() => {
      nudges.current += 1
      echoSay('nudge')
    }, IDLE_MS)
    return () => window.clearTimeout(id)
  }, [scene, exitOpen, missions, panel])
}

/** The companion: a small violet orb in the corner, one line at a time, three questions on request. */
export function Echo() {
  const t = useT()
  const off = useMotionOff()
  const lang = useMuseumStore((s) => s.language)
  const echo = useUiStore((s) => s.echo)
  const scene = useActiveScene()
  const [idx, setIdx] = useState(0)
  const [shown, setShown] = useState(false)
  const [asking, setAsking] = useState(false)
  const [typed, setTyped] = useState(false)
  const [skip, setSkip] = useState(0)
  const lastN = useRef(0)

  useEchoDirector(scene)

  // a new utterance starts from its first line
  useEffect(() => {
    if (!echo || echo.n === lastN.current) return
    lastN.current = echo.n
    setIdx(0)
    setTyped(false)
    setShown(true)
  }, [echo])

  // once a line is fully typed it stays a moment, then the next one starts (or the bubble fades)
  useEffect(() => {
    if (!shown || !echo || !typed) return
    const id = window.setTimeout(() => {
      if (idx < echo.lines.length - 1) {
        setTyped(false)
        setIdx(idx + 1)
      } else setShown(false)
    }, HOLD_MS)
    return () => window.clearTimeout(id)
  }, [shown, idx, echo, typed])

  // click the bubble: finish typing first, then move on
  const poke = () => {
    if (!typed) setSkip((n) => n + 1)
    else if (echo && idx < echo.lines.length - 1) {
      setTyped(false)
      setIdx(idx + 1)
    } else setShown(false)
  }

  const visible = scene === 'lobby' || scene === 'hall' || scene === 'archive'
  if (!visible) return null

  const line = shown && echo ? echo.lines[Math.min(idx, echo.lines.length - 1)][lang] : ''
  const ask = async (kind: AskKind) => {
    setAsking(false)
    sayLines(await askEcho(kind))
  }

  return (
    <div className="pointer-events-none fixed right-3 bottom-3 z-30 flex max-w-[min(26rem,calc(100vw-1.5rem))] items-end gap-3 sm:right-5 sm:bottom-5">
      <div className="flex min-w-0 flex-col items-end gap-2">
        <AnimatePresence>
          {asking && (
            <motion.div
              initial={{ opacity: 0, y: off ? 0 : 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="pointer-events-auto flex flex-wrap justify-end gap-2"
            >
              {asks.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => ask(k)}
                  className="rounded-full border border-memory/50 bg-night/90 px-3 py-1.5 text-sm text-white hover:bg-memory hover:text-night"
                >
                  {ASK[k][lang]}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence mode="wait" initial={false}>
          {line && (
            <motion.button
              key={`${echo?.n}-${idx}`}
              type="button"
              onClick={poke}
              initial={{ opacity: 0, y: off ? 0 : 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: off ? 0 : 0.4 }}
              className="pointer-events-auto w-[min(24rem,calc(100vw-6rem))] rounded-2xl rounded-br-sm border-2 border-memory/50 bg-night/95 px-4 py-3 text-left shadow-xl backdrop-blur"
            >
              <span className="mb-1 flex items-center gap-2 text-xs font-bold tracking-widest text-memory uppercase">
                <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full bg-future" />
                {ECHO_NAME}
              </span>
              <Typewriter
                key={`${echo?.n}-${idx}`}
                text={line}
                skip={skip}
                silent
                onDone={() => setTyped(true)}
                className="block text-base leading-relaxed text-white"
              />
            </motion.button>
          )}
        </AnimatePresence>
        <p aria-live="polite" className="sr-only">
          {line}
        </p>
      </div>
      <button
        type="button"
        aria-label={`${ECHO_NAME} — ${t.askQuestion}`}
        aria-expanded={asking}
        onClick={() => setAsking((a) => !a)}
        className="pointer-events-auto relative h-12 w-12 shrink-0 rounded-full bg-gradient-to-br from-memory to-violet-700 shadow-[0_0_20px_rgba(196,181,253,0.55)] focus-visible:outline-2 focus-visible:outline-white"
      >
        <span
          aria-hidden="true"
          className={`absolute top-1/2 left-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-future shadow-[0_0_10px_#7dd3fc] ${off ? '' : 'animate-pulse'}`}
        />
      </button>
    </div>
  )
}
