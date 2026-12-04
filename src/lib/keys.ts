/**
 * Keyboard helpers shared by every global key handler.
 * Rule: global handlers (3D corridor, exhibit list, paddle…) ignore keys typed in a field,
 * and anything with its own arrow behaviour (slider, terminal) handles them locally.
 */
export const inField = (e: KeyboardEvent): boolean => {
  const el = e.target
  return (
    el instanceof HTMLElement &&
    (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.getAttribute('role') === 'slider')
  )
}
