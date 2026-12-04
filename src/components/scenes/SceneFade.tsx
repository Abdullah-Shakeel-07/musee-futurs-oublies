import { useState } from 'react'
import { useUiStore } from '../../store/useUiStore'

const LIGHT = 'radial-gradient(circle, rgba(255,255,255,0.98), rgba(167,139,250,0.85) 55%, #211936)'
const DARK = '#211936'

/**
 * Veil that hides the swap between two scenes. It keeps its colour while fading out
 * (no flash), fades in quickly and out slowly.
 */
export function SceneFade() {
  const veil = useUiStore((s) => s.veil)
  const [tone, setTone] = useState<'dark' | 'light'>('dark')
  if (veil && veil !== tone) setTone(veil) // remembered so the fade-out keeps the same colour
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[65]"
      style={{
        opacity: veil ? 1 : 0,
        background: (veil ?? tone) === 'light' ? LIGHT : DARK,
        transition: veil ? 'opacity 550ms cubic-bezier(0.4,0,1,1)' : 'opacity 1100ms cubic-bezier(0,0,0.2,1)',
      }}
    />
  )
}
