/** What every station game receives from its panel. */
export interface GameProps {
  /** Call this ONCE when the visitor wins: the museum adds the fragment, flashes it and updates the Journal. */
  onWin: () => void
  /** true if the fragment was already found (show a "done" state, never lock the player out) */
  won: boolean
  /** Current language, for the game's own texts */
  lang: 'fr' | 'en'
}

/** The vault puzzle gets its own callback. */
export interface VaultPuzzleProps {
  /** Call when the puzzle is solved: plays the vault animation and enters the hall. */
  onSolve: () => void
  lang: 'fr' | 'en'
  /** Opened again from the hall map after the vault is already open: nothing is unlocked again */
  replay?: boolean
  /** Called as soon as the 3 puzzles are solved (before the visitor presses "Open the vault") */
  onDone?: () => void
}
