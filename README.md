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

## Guided tour, donations, 404

- **Guided tour** (3D and 2D): flies or scrolls from exhibit to exhibit in year
  order, opens each card and reads it aloud with the browser's speech synthesis
  (fr-FR or en-US). Crossing 2026 triggers a portal effect and says "You are
  entering the future…". It follows the current room filter; Pause / Resume,
  Next and Stop are available, and `Esc` stops it. Each exhibit read counts as
  "Listen" (+25 memory).
- **Donate a memory from the future:** an accessible form (labels, validation
  messages, focus trap, `Esc` to close). The donation is saved in the shared
  store (localStorage) and appears as a fading exhibit in both the 2D timeline
  and the 3D corridor, marked "Donated by …". Visitor text is only ever rendered
  as plain text.
- **404 page:** a broken time portal in a starfield. `vercel.json` rewrites every
  path to `index.html` so client-side routes work on Vercel.

## Visit experience

- **Welcome flow**: three skippable screens (the time-travel story, how to move / switch to 2D, how to restore memories), shown once; the **?** button reopens them.
- **Exhibit card**: icon, year, room, era, full text, memory bar, "Born from", and for real exhibits "What this made possible" (links to the future exhibits rooted in it). Previous / Next walk through exhibits in year order (the 3D camera follows).
- **Search** (title, year, text, current language) flies the camera in 3D or scrolls in 2D.
- **Shareable links**: every exhibit has a URL hash (`#exhibit-<id>`) that opens it directly in either view.
- **Progress**: "Exhibits visited X / Y", plus a small visit-progress indicator in every scene.
- **Settings**: language, 2D/3D, readable mode, reduced motion, sound, and "Reset my visit" (with confirmation). On phones the top bar collapses into this menu.
- **3D atmosphere**: each room has its own colour and a small floating sign with its name.

> Open Graph: `index.html` points to `/og-image.png`. After deployment, make `og:image` (and add `og:url`) absolute, e.g. `https://your-site.example/og-image.png`, so social networks can fetch it.

## Story flow

The visitor came back from 2046 with partial amnesia and rebuilds the missing connections by finding **fragments**. Three stages — *Awakening* (entrance + stairs), *Exploration* (lobby + hall), *Final Archive* — in both the 3D museum (one persistent `<Canvas>`, scenes in `src/three/scenes/`) and the accessible 2D view (same store, same steps). Progress is persisted; returning visitors get **Continuer** / **Recommencer**.

- **Lobby**: the vault (demo unlock, visitor pass, or the Cyber Escape puzzle).
- **Hall**: the gallery (*Connections*: reconnect 3 future exhibits to their past roots) and the stations, a museum map and the **Journal**.
- **Fragments**: `frag-vault` + any 2 of `frag-gallery`, `frag-wall`, `frag-salon` open the Final Archive; `frag-terminal` is an optional secret. Texts in `src/lib/narrative.ts`.
- **ÉCHO**: the AI companion (hints, recap, next step), reachable everywhere with `E`.

## Challenges inside the museum

| In the museum | Challenge | Code |
|---|---|---|
| Le Mur de l'Oubli (brick-breaker) | Casse-site | `src/games/WallGame.tsx` |
| Le Salon du Hasard (chips, wheel, "Real or invented?") | CGI — All in | `src/games/SalonGame.tsx`, `src/games/salon/`, `api/fakes.ts` |
| Le Terminal des Archives (the museum as text for `curl`) | curl-moi ça | `api/curl.ts`, `src/games/TerminalGame.tsx` |
| ÉCHO (AI companion) + page `/echo` | Copilote Responsable | `src/components/echo/`, `api/echo.ts`, `src/components/EchoAbout.tsx` |

See **[docs/JURY_GUIDE.md](docs/JURY_GUIDE.md)** for the jury guide (where, how to use, mechanics, AI, bonus references, how to run). Server secrets go in environment variables — see `.env.example`.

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

## Terminal version (curl-moi ça)

`curl -sL --max-time 10 https://musee-futurs-oublies.vercel.app` returns the museum as 80-column text
(browsers still get the website). On Windows, use `curl.exe`. Screens: `/`, `/timeline`, `/exhibit/<id>`,
`/rooms/<room>`, `/memory`, `/help`, `/journal` (secret). `?lang=en`, `?color=0`.
Interaction: `curl -sL -X POST -d action=listen https://…/exhibit/f2046-moon/restore` raises that memory;
the website reads the same values from `/api/state`. State lives in Firestore
(`FIREBASE_SERVICE_ACCOUNT` env var; falls back to in-memory without it). Code: `api/curl.ts`, `api/_lib/text/`.
