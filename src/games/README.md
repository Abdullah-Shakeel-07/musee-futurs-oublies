# Games — one file per challenge

Everything a challenge needs lives in **this folder**. You should not have to touch anything else.

| Challenge | File | Where it shows up | You call |
|---|---|---|---|
| Casse-site | `WallGame.tsx` (brick-breaker, canvas) | Casse-site station | `onWin()` |
| CGI All in | `SalonGame.tsx` + `salon/` (cards, wheel, fakes API) | All in sur l'expérience utilisateur station | `onWin()` |
| curl-moi ça | `TerminalGame.tsx` | curl-moi ça station (optional secret) | `onWin()` |
| Cyber Escape Challenge (3 puzzles: vault-1, vault-2, vault-3) | `VaultPuzzle.tsx` | Vault in the lobby + hall map | `onSolve()` |

## How it works
- Each component is rendered inside a dialog (title, close button, focus trap and Esc are handled for you).
- Props are in `types.ts`: `onWin`, `won` (already found — show a "done" state) and `lang` (`'fr' | 'en'`).
- `onWin()` adds the story fragment, plays the memory flash, announces it and updates the Journal.
- Each file keeps its exported name and props, so a game can be swapped without touching the rest.

## Rules
- Keep it short (1–2 min), playable by keyboard, with visible focus and labels.
- Both languages: put your texts in a local `TEXT = { fr: …, en: … }` object (no need to edit `src/i18n.ts`).
- Never lock the player out: a visitor must be able to progress even if they skip or fail.
- No external assets (royalty-free only). Styling: Tailwind classes, dark cyan/purple theme.
- Don't import from other game files. Shared state: `useMuseumStore` (read-only is enough).
- `data-primary` on an element = the one that receives focus when the dialog opens.

## ÉCHO (the AI companion) — optional signals
- `echoWrongAnswer('<puzzleId>')` (from `src/lib/echoSignals.ts`): call it on a wrong answer. After 2 wrong answers ÉCHO's core starts to pulse (no popup). Puzzle ids: `vault`, `gallery`, `wall`, `salon`, `terminal`, `archive`, and the vault puzzles `vault-1`, `vault-2`, `vault-3`.
- Hints for each puzzle are in `src/shared/narrative.ts` (`HINTS`, 3 levels): ÉCHO's "Hint" button reads them while your game's dialog is open.

## Shared helpers
- `sfx.ts`: Web Audio sound effects that follow the global sound toggle.
- Memory chips: `useMuseumStore.getState().earnChips(n)` / `spendChips(n)` (shown in the overlay).
- `POST /api/fakes` (`{ lang, count }` → `{ fakes, aiUsed }`) is called by `salon/fakes.ts`; 8 local fakes are used if it fails.
