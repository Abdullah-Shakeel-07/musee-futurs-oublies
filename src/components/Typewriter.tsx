import { useEffect, useRef, useState } from 'react'
import { useMotionOff } from '../hooks/useMotionOff'

const PAUSE: Record<string, number> = { '.': 260, '?': 260, '!': 260, ',': 120, '—': 160, '…': 200 }

/**
 * Types its text out character by character (the full text is always in the DOM for screen readers,
 * and shows instantly with reduced motion). Bump `skip` to finish the line at once.
 */
export function Typewriter({
  text,
  speed = 26,
  skip = 0,
  silent = false,
  onDone,
  className,
}: {
  text: string
  speed?: number
  skip?: number
  /** The parent already announces the text to screen readers */
  silent?: boolean
  onDone?: () => void
  className?: string
}) {
  const off = useMotionOff()
  const [n, setN] = useState(off ? text.length : 0)
  const [prevText, setPrevText] = useState(text)
  const done = useRef(onDone)
  const baseSkip = useRef(skip)
  useEffect(() => {
    done.current = onDone
  })

  // new text starts over (adjusting state while rendering, the React-approved way)
  if (prevText !== text) {
    setPrevText(text)
    setN(off ? text.length : 0)
  }

  // click / key: finish the line
  useEffect(() => {
    if (skip !== baseSkip.current) setN(text.length)
  }, [skip, text.length])

  useEffect(() => {
    if (n >= text.length) {
      if (text) done.current?.()
      return
    }
    const id = window.setTimeout(() => setN(n + 1), speed + (PAUSE[text[n - 1]] ?? 0))
    return () => window.clearTimeout(id)
  }, [n, text, speed])

  return (
    <span className={className}>
      <span aria-hidden="true">
        {text.slice(0, n)}
        <span className="opacity-0">{text.slice(n)}</span>
      </span>
      {!silent && <span className="sr-only">{text}</span>}
    </span>
  )
}
