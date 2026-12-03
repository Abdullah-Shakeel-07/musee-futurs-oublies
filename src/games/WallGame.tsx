/*
 * Challenge: CASSE-SITE — the "Wall of Forgetting".
 * Shown inside the Wall station's dialog. Replace the placeholder below with the game.
 * Rules: call `onWin()` once when won. Keep it short (1–2 min), keyboard-accessible, FR + EN.
 */
import { useState } from 'react'
import type { GameProps } from './types'

const TEXT = {
  fr: { intro: 'Un mur de briques vacille. Frappe-le.', hit: 'Briser une brique', left: (n: number) => `Encore ${n}…` },
  en: { intro: 'A brick wall flickers. Strike it.', hit: 'Break a brick', left: (n: number) => `${n} more…` },
}

export function WallGame({ onWin, won, lang }: GameProps) {
  const t = TEXT[lang]
  const [hits, setHits] = useState(0)
  const left = 3 - hits
  const hit = () => {
    setHits(hits + 1)
    if (hits + 1 >= 3) onWin()
  }
  return (
    <div>
      <p className="text-slate-100">{t.intro}</p>
      <div aria-hidden="true" className="mt-3 grid grid-cols-6 gap-1">
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} className={`h-6 rounded-sm border border-rose-300/40 transition-opacity ${won || i < hits * 4 ? 'opacity-10' : 'bg-rose-400/20'}`} />
        ))}
      </div>
      {!won && (
        <button type="button" data-primary onClick={hit} className="mt-4 w-full rounded-full bg-memory px-5 py-2 font-semibold text-night hover:bg-white">
          🧱 {t.hit} · {t.left(left)}
        </button>
      )}
    </div>
  )
}
