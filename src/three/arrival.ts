import { useRef } from 'react'

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)

/**
 * Arrival move: returns a function giving 0 → 1 (eased) over the first seconds of a scene,
 * so every scene starts with the camera already gliding in instead of a cut to a still frame.
 */
export function useArrival(seconds = 2.4, motionOff = false) {
  const start = useRef<number | null>(null)
  return (time: number) => {
    if (motionOff) return 1
    if (start.current === null) start.current = time
    return easeOut(Math.min(1, (time - start.current) / seconds))
  }
}
