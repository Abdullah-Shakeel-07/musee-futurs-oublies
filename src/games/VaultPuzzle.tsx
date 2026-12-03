/*
 * Challenge: CYBER ESCAPE — the vault puzzle.
 * Mounted inside the vault dialog, above the demo / visitor-pass buttons (which stay as the
 * accessible fallback). Render the puzzle here and call `onSolve()` when it is solved.
 * Currently renders nothing.
 */
import type { VaultPuzzleProps } from './types'

export function VaultPuzzle(_props: VaultPuzzleProps) {
  return <div data-slot="cyber-escape" />
}
