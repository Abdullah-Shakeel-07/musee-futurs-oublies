# Le Musée des Futurs Oubliés

*The Museum of Forgotten Futures* — a project for **La Nuit de l'Info 2026**.

> Vos souvenirs du futur s'effacent déjà. Le temps presse.
> *Your memories of the future are already fading. Time is running out.*

By typing something into a strange AI, you were sent 20 years ahead, to 2046,
and saw humanity's great inventions. Back in 2026, the memories are fading.
This museum is a timeline from 2006 to 2046:

- **2006–2026** — real achievements, always clear, with a link to their source.
- **2026–2046** — imagined future achievements that **fade** (blur, greyscale,
  missing letters). Each has a memory score from 0 to 100. Visitors restore it
  by reading, listening, or answering a quiz about the past achievement the
  future one grew from. Memories decay by 2 points every 30 seconds.

Bilingual (French by default / English), with room filters (health, space,
planet, digital, humanity).

## Accessibility

- Semantic HTML, full keyboard navigation, visible focus, skip link.
- **Readable mode** removes every blur, fade and glitch effect and enlarges text.
- Glitched titles keep the real title in `aria-label`; the visual text is `aria-hidden`.
- An `aria-live` region announces restored memories.
- Respects `prefers-reduced-motion` (plus an in-app toggle).
- Audio reading of exhibits via the browser's Web Speech API.

## Tech

Vite · React 19 · TypeScript · Tailwind CSS v4 · framer-motion · zustand
(persisted to `localStorage`).

```bash
npm install
npm run dev      # development server
npm run build    # type-check + production build into dist/
npm run lint
```

State lives in `src/store/useMuseumStore.ts`; components only use that hook, so
the storage can later be swapped for a backend such as Supabase.

## Royalty-free resources

No copyrighted images are used: the visuals are emoji, CSS and system fonts.
Facts come from Wikipedia (linked on each real exhibit).

## Licences

- **Code:** MIT — see [LICENSE](LICENSE).
- **Texts and content:** CC BY-SA 4.0 — see [LICENSE-CONTENT.md](LICENSE-CONTENT.md).
