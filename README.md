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

## Two ways to visit

- **3D museum (default):** an immersive night gallery built with React Three
  Fiber. A time portal pulls you in, then you travel down a long corridor — 2006
  at the entrance, 2046 at the far end — with the exhibits hanging on both walls.
  Past 2026 the fog thickens and the memories flicker and fade. Restoring one
  triggers a burst of light.
  - Move: scroll wheel / trackpad, `↑ ↓` or `W S`, touch drag, or click the
    timeline bar at the bottom. `← →` jump to the previous/next exhibit,
    `Enter` opens it, `Esc` closes it.
  - Optional ambient soundtrack, synthesised in the browser (muted by default).
- **Accessible 2D view:** the same exhibits and features as a plain scrolling
  timeline. It is used automatically when WebGL is unavailable or the visitor
  prefers reduced motion, and a button always lets you switch between the views.

## Accessibility

- Semantic HTML, full keyboard navigation, visible focus, skip link.
- In 3D, every frame is also a real button (Tab / `← →`), the camera follows
  keyboard focus, and the current year and exhibit are announced to screen readers.
- **Readable mode** removes every blur, fade and glitch effect and enlarges text.
- Glitched titles keep the real title in `aria-label`; the visual text is `aria-hidden`.
- An `aria-live` region announces restored memories.
- Respects `prefers-reduced-motion` (plus an in-app toggle).
- Audio reading of exhibits via the browser's Web Speech API.

## Tech

Vite · React 19 · TypeScript · Tailwind CSS v4 · framer-motion · zustand
(persisted to `localStorage`) · three.js, @react-three/fiber, drei and
postprocessing (bloom, vignette) for the 3D museum, lazy-loaded.

```bash
npm install
npm run dev      # development server
npm run build    # type-check + production build into dist/
npm run lint
```

State lives in `src/store/useMuseumStore.ts`; components only use that hook, so
the storage can later be swapped for a backend such as Supabase.

## Royalty-free resources

No copyrighted images, 3D models or audio files are used: the visuals are
emoji, CSS and procedural geometry, and the soundtrack is generated live with
the Web Audio API. The only bundled asset is the Inter font (SIL Open Font
License).
Facts come from Wikipedia (linked on each real exhibit).

## Licences

- **Code:** MIT — see [LICENSE](LICENSE).
- **Texts and content:** CC BY-SA 4.0 — see [LICENSE-CONTENT.md](LICENSE-CONTENT.md).
