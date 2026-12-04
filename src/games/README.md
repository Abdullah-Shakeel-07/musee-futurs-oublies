# Games — one file per challenge

Everything a challenge needs lives in **this folder**. You should not have to touch anything else.

| Challenge | File | Where it shows up | You call |
|---|---|---|---|
| Casse-site | `WallGame.tsx` (brick-breaker, canvas) | Wall of Forgetting station | `onWin()` |
| CGI All in | `SalonGame.tsx` + `salon/` (cards, wheel, fakes API) | Salon du Hasard station | `onWin()` |
| curl-moi ça | `TerminalGame.tsx` | Archive Terminal station (optional secret) | `onWin()` |
| Cyber Escape | `VaultPuzzle.tsx` | Vault in the lobby | `onSolve()` |
| Copilote Responsable | `CuratorChat.tsx` | Curator dialog | — |

## How it works
- Each component is rendered inside a dialog (title, close button, focus trap and Esc are handled for you).
- Props are in `types.ts`: `onWin`, `won` (already found — show a "done" state) and `lang` (`'fr' | 'en'`).
- `onWin()` adds the story fragment, plays the memory flash, announces it and updates the Journal.
- The current content of each file is a **placeholder** — replace it freely, keep the exported name and props.

## Rules
- Keep it short (1–2 min), playable by keyboard, with visible focus and labels.
- Both languages: put your texts in a local `TEXT = { fr: …, en: … }` object (no need to edit `src/i18n.ts`).
- Never lock the player out: a visitor must be able to progress even if they skip or fail.
- No external assets (royalty-free only). Styling: Tailwind classes, dark cyan/purple theme.
- Don't import from other game files. Shared state: `useMuseumStore` (read-only is enough).
- `data-primary` on an element = the one that receives focus when the dialog opens.

## ÉCHO (the AI companion) — optional signals
- `echoWrongAnswer('<puzzleId>')` (from `src/lib/echoSignals.ts`): call it on a wrong answer. After 2 wrong answers ÉCHO's core starts to pulse (no popup). Puzzle ids: `vault`, `gallery`, `wall`, `salon`, `terminal`.
- Hints for each puzzle are in `src/lib/narrative-temp.ts` (`HINTS`, 3 levels): ÉCHO's "Hint" button reads them while your game's dialog is open.

## Shared helpers
- `sfx.ts`: Web Audio sound effects that follow the global sound toggle.
- Memory chips: `useMuseumStore.getState().earnChips(n)` / `spendChips(n)` (shown in the overlay).
- `POST /api/fakes` (`{ lang, count }` → `{ fakes, aiUsed }`) is called by `salon/fakes.ts`; 8 local fakes are used if it fails.
