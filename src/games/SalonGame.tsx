/*
 * Challenge: CGI ALL IN — the "Salon of Chance".
 * Shown inside the Salon station's dialog. Replace the placeholder below with the game.
 * Rules: call `onWin()` once when won. Keep it short (1–2 min), keyboard-accessible, FR + EN.
 */
import { useState } from 'react'
import type { GameProps } from './types'

const TEXT = {
  fr: { intro: 'Trois cartes, face cachée. Choisis-en une.', card: (n: number) => `Carte ${n}` },
  en: { intro: 'Three cards, face down. Pick one.', card: (n: number) => `Card ${n}` },
}

export function SalonGame({ onWin, won, lang }: GameProps) {
  const t = TEXT[lang]
  const [picked, setPicked] = useState<number | null>(null)
  return (
    <div>
      <p className="text-slate-100">{t.intro}</p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {[1, 2, 3].map((n) => (
          <button
            key={n}
            type="button"
            data-primary={n === 1 || undefined}
            disabled={won}
            onClick={() => {
              setPicked(n)
              onWin()
            }}
            className={`rounded-xl border px-2 py-6 text-lg font-bold disabled:opacity-60 ${picked === n ? 'border-past bg-past/20 text-white' : 'border-white/30 text-white hover:bg-white/10'}`}
          >
            🂠 <span className="sr-only">{t.card(n)}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
