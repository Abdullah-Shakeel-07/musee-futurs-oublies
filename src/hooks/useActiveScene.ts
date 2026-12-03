import { useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'
import type { Scene } from '../types'

/** The landing scene is always shown first; the saved scene is only resumed on request. */
export function useActiveScene(): Scene {
  const landed = useUiStore((s) => s.landed)
  const scene = useMuseumStore((s) => s.scene)
  return landed ? scene : 'entrance'
}
