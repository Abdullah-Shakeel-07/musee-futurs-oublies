import { useEffect, useRef, type RefObject } from 'react'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Open dialogs: only the one drawn on top reacts to Esc and Tab (a dialog over a dialog closes alone). */
const stack: { id: symbol; el: HTMLElement | null }[] = []

/** z-index of the dialog's full-screen layer (its nearest fixed ancestor). */
const layer = (el: HTMLElement | null) => {
  for (let n = el; n; n = n.parentElement) {
    const cs = getComputedStyle(n)
    if (cs.position === 'fixed') return Number(cs.zIndex) || 0
  }
  return 0
}
/** The visually top-most open dialog (same layer: the most recent one). */
const top = () => stack.reduce<(typeof stack)[number] | undefined>((best, d) => (!best || layer(d.el) >= layer(best.el) ? d : best), undefined)

/** Accessible modal behaviour: focus inside, Tab trapped, Esc closes, focus restored on close. */
export function useModal(ref: RefObject<HTMLElement | null>, onClose: () => void, initial?: string, active = true) {
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  })

  useEffect(() => {
    if (!active) return // suspended (another dialog is on top)
    const me = Symbol('modal')
    const root = ref.current
    stack.push({ id: me, el: root })
    const previous = document.activeElement as HTMLElement | null
    const first = initial ? root?.querySelector<HTMLElement>(initial) : root?.querySelector<HTMLElement>(FOCUSABLE)
    first?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (top()?.id !== me) return
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        close.current()
      } else if (e.key === 'Tab' && root) {
        const items = [...root.querySelectorAll<HTMLElement>(FOCUSABLE)]
        if (!items.length) return
        const a = items[0]
        const z = items[items.length - 1]
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault()
          z.focus()
        } else if (!e.shiftKey && document.activeElement === z) {
          e.preventDefault()
          a.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      stack.splice(stack.findIndex((d) => d.id === me), 1)
      previous?.focus?.()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active])
}
