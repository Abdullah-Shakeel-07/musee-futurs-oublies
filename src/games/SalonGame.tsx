/*
 * Challenge: CGI ALL IN — "All in sur l'expérience utilisateur", casino mechanics that improve the experience.
 *  - Memory chips (🪙): earned across the museum, spent on ÉCHO hints, restoring exhibits, bets.
 *  - "Real or invented?": 5 cards (real exhibits + AI-invented fakes from /api/fakes), bets, odds, the "tell".
 *  - "The Wheel of Time": 1 chip, lands on a random exhibit and flies the camera there.
 *
 * Fills the Salon station's dialog. Calls `onWin()` when a round of 5 cards is finished (win or lose) or on skip.
 */
import { useEffect, useState } from 'react'
import { useUiStore } from '../store/useUiStore'
import { useMuseumStore } from '../store/useMuseumStore'
import { sfx } from './sfx'
import { RealOrInvented } from './salon/RealOrInvented'
import { Wheel } from './salon/Wheel'
import type { GameProps } from './types'

const TEXT = {
  fr: {
    intro: 'En 2046, j’ai appris que beaucoup de découvertes sont des hasards heureux. Ici, on joue avec la chance… mais jamais avec de l’argent.',
    cards: 'Vrai ou inventé ?',
    wheel: 'La Roue du Temps',
    skip: 'Passer (recevoir le souvenir)',
    chips: (n: number) => `${n} jeton${n > 1 ? 's' : ''} de mémoire`,
    tabs: 'Jeux du Salon',
    done: 'Déjà retrouvé. Joue encore pour gagner des jetons.',
    jackpotEgg: '7-7-7 ! Jackpot caché : +1 jeton.',
  },
  en: {
    intro: 'In 2046 I learned that many discoveries are happy accidents. Here we play with luck… but never with money.',
    cards: 'Real or invented?',
    wheel: 'The Wheel of Time',
    skip: 'Skip (get the memory)',
    chips: (n: number) => `${n} memory chip${n > 1 ? 's' : ''}`,
    tabs: 'Salon games',
    done: 'Already found. Play again to earn chips.',
    jackpotEgg: '7-7-7! Hidden jackpot: +1 chip.',
  },
}

export function SalonGame({ onWin, won, lang }: GameProps) {
  const t = TEXT[lang]
  const chips = useMuseumStore((s) => s.chips)
  const [tab, setTab] = useState<'cards' | 'wheel'>('cards')

  // Easter egg: 7-7-7 (three sevens in a row, like a slot machine) pays out once per visit
  useEffect(() => {
    let run = 0
    const onKey = (e: KeyboardEvent) => {
      run = e.key === '7' && !(e.target as HTMLElement).matches('input, textarea') ? run + 1 : 0
      if (run === 3) {
        run = 0
        const m = useMuseumStore.getState()
        if (m.done['salon:777']) return
        m.markDone('salon:777')
        m.earnChips(1)
        sfx.jackpot()
        useUiStore.getState().announce(t.jackpotEgg, true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [t.jackpotEgg])
  const tabBtn = (active: boolean) =>
    `rounded-full border px-4 py-1.5 text-sm font-semibold ${active ? 'border-past bg-past text-night' : 'border-white/40 text-white hover:bg-white/10'}`
  return (
    <div>
      <p className="text-sm text-slate-100">{t.intro}</p>
      {won && <p className="mt-1 text-xs text-emerald-300">{t.done}</p>}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label={t.tabs} className="flex gap-2">
          <button type="button" data-primary aria-pressed={tab === 'cards'} className={tabBtn(tab === 'cards')} onClick={() => setTab('cards')}>
            🃏 {t.cards}
          </button>
          <button type="button" aria-pressed={tab === 'wheel'} className={tabBtn(tab === 'wheel')} onClick={() => setTab('wheel')}>
            🎡 {t.wheel}
          </button>
        </div>
        <span role="status" aria-label={t.chips(chips)} className="rounded-full border border-past/50 px-3 py-1 text-sm font-semibold text-past">
          <span aria-hidden="true">🪙 {chips}</span>
        </span>
      </div>
      <div className="mt-4">
        {tab === 'cards' ? <RealOrInvented lang={lang} onFinish={onWin} /> : <Wheel lang={lang} />}
      </div>
      {!won && (
        <button type="button" onClick={onWin} className="mt-3 min-h-11 px-2 text-sm text-slate-300 underline hover:text-white">
          ⏭ {t.skip}
        </button>
      )}
    </div>
  )
}
