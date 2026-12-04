/**
 * Keyboard helpers shared by every global key handler.
 * Rule: global handlers (3D corridor, exhibit list, paddle…) ignore keys typed in a field,
 * and anything with its own arrow behaviour (slider, terminal) handles them locally.
 * Keys typed inside ÉCHO's drawer count as "in a field" too.
 */

/** True when the key was typed inside ÉCHO's drawer (its buttons and input are not game controls). */
export const inEcho = (e: KeyboardEvent): boolean => e.target instanceof Element && !!e.target.closest('[data-echo]')

export const inField = (e: KeyboardEvent): boolean => {
  const el = e.target
  return (
    el instanceof HTMLElement &&
    (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.getAttribute('role') === 'slider' || inEcho(e))
  )
}
