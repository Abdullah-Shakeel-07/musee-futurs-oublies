# curl-moi ça — submission notes

Team: **BootLoader_x86**

**Root URL:** `https://musee-futurs-oublies.vercel.app`

Every screen is plain text, UTF-8, at most 80 columns, with ANSI colours on by default
(add `?color=0` to remove them). English: `/en` in front of the path or `?lang=en`.

## The three commands for the jury (in this order)

```bash
# 1. Home: name of the app, its purpose in three lines, the list of commands
curl -sL --max-time 10 https://musee-futurs-oublies.vercel.app

# 2. A memory restored from the terminal (POST)
curl -sL --max-time 10 -X POST -d action=listen \
  https://musee-futurs-oublies.vercel.app/exhibit/f2035-mars/restore

# 3. The state of the museum memory, now changed
curl -sL --max-time 10 https://musee-futurs-oublies.vercel.app/memory
```

## What each one shows

| # | Command | You see |
|---|---|---|
| 1 | `/` | The banner, **three lines** saying what the museum is, the list of commands (with an example for each), the language/colour options and the footer. |
| 2 | `POST /exhibit/f2035-mars/restore` | A before/after memory bar for that exhibit (`action=listen` adds 25 points, `action=read` adds 10) and the restored text. |
| 3 | `/memory` | The memory of every future exhibit, the average, and the number of restorations made from a terminal. |

**Extra step:** after the POST, **run `/memory` again** (command 3) to see the change: the
restored exhibit's bar went up and "Restaurations depuis un terminal" increased by one.

Other screens: `/timeline` (the whole 2006–2046 timeline), `/exhibit/<id>`,
`/rooms/<health|space|planet|digital|society>`, `/help`, and `/journal` (a bonus logbook).

## Checking the change on the website

1. Open `https://musee-futurs-oublies.vercel.app` in a browser and choose the **Final** profile
   (the terminal uses the same profile by default).
2. Open the same exhibit (*Mars* in 2035) in the gallery, in 3D or in the accessible 2D view.
3. The card shows its own memory bar and, below it, the line
   **"Mémoire collective (site + terminal) : X %"** (English: *Shared memory (site + terminal): X%*).
   `X` is the value `/memory` printed in the terminal.
4. The Journal (and the 2D page's memory meter) show the average and
   **"Restaurations depuis un terminal : N"**.
5. The values refresh by themselves every 15 seconds and when the tab regains focus; no reload is needed.
   If the API is unreachable the lines are hidden rather than showing an error.

Reading `/journal` in a terminal also unlocks the optional "message secret" fragment on the website.

## Profiles (optional)

`/u/final` (default), `/u/test` and `/u/guest` (nothing is saved) can be put in front of a path.
They are only mentioned on `/help`.
