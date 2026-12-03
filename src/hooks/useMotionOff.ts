import { useReducedMotion } from 'framer-motion'
import { useMuseumStore } from '../store/useMuseumStore'

/** True when animations must be avoided (OS setting or the in-app toggle). */
export function useMotionOff(): boolean {
  const manual = useMuseumStore((s) => s.reducedMotion)
  const os = useReducedMotion()
  return manual || !!os
}
