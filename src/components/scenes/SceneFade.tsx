import { useUiStore } from '../../store/useUiStore'

/** Veil that hides the swap between two scenes (dark, or a flash of light). */
export function SceneFade() {
  const veil = useUiStore((s) => s.veil)
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[65] transition-opacity duration-[400ms]"
      style={{
        opacity: veil ? 1 : 0,
        background:
          veil === 'light'
            ? 'radial-gradient(circle, rgba(255,255,255,0.98), rgba(170,150,255,0.85) 55%, #0b0d1a)'
            : '#04050d',
      }}
    />
  )
}
