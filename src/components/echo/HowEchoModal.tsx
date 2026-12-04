import { useEffect, useRef } from 'react'
import { useUiStore } from '../../store/useUiStore'
import { EchoAbout } from '../EchoAbout'

const close = () => useUiStore.setState({ howOpen: false })

/**
 * "How does ÉCHO work?" shown INSIDE the museum (no route change, so the scene, the open panel and
 * the progress stay exactly as they were). The same content is still served at /echo for the jury.
 */
export function HowEchoModal() {
  const open = useUiStore((s) => s.howOpen)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    root.current?.querySelector<HTMLElement>('[data-primary]')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        useUiStore.setState({ howOpen: false })
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      previous?.focus?.()
    }
  }, [open])

  if (!open) return null
  return (
    <div ref={root} role="dialog" aria-modal="true" aria-label="ÉCHO" className="fixed inset-0 z-[80] overflow-y-auto bg-night">
      <EchoAbout onBack={close} />
    </div>
  )
}
