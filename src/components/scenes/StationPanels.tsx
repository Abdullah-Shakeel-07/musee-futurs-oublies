/*
 * Station dialogs. The games themselves live in `src/games/` (one file per challenge):
 * each dialog just wraps a game and shows the fragment it gives.
 */
import { getStation } from '../../data/stations'
import { SalonGame } from '../../games/SalonGame'
import { TerminalGame } from '../../games/TerminalGame'
import { WallGame } from '../../games/WallGame'
import { useT } from '../../i18n'
import { discoverFragment } from '../../lib/fragments'
import { TERMINAL_HEADING } from '../../lib/webTerminal'
import { FRAGMENTS } from '../../lib/narrative'
import { closePanel } from '../../lib/scenes'
import { useMuseumStore } from '../../store/useMuseumStore'
import { PanelShell } from './PanelShell'



const btnGhost = 'w-full rounded-full border border-white/40 px-5 py-2 font-semibold text-white hover:bg-white/10'

/** The fragment a station gives, shown once it is in the Journal. */
function Revealed({ id }: { id: string }) {
  const t = useT()
  const lang = useMuseumStore((s) => s.language)
  const frag = FRAGMENTS.find((f) => f.id === id)
  if (!frag) return null
  return (
    <div className="mt-4 rounded-2xl border border-future/50 bg-future/10 p-4">
      <p className="text-xs font-semibold tracking-widest text-future uppercase">✦ {frag.title[lang]}</p>
      <p className="mt-1 text-base leading-relaxed text-white">{frag.text[lang]}</p>
      <p className="mt-2 text-xs text-slate-300">{t.fragmentGot}</p>
    </div>
  )
}

type Game = typeof WallGame

/** Wraps a game in its dialog; winning records the fragment (Journal, flash, announcement). */
function StationDialog({ station, fragment, Game, closeLabel = true }: { station: 'wall' | 'salon' | 'terminal'; fragment: string; Game: Game; closeLabel?: boolean }) {
  const t = useT()
  const lang = useMuseumStore((s) => s.language)
  const st = getStation(station)!
  const won = useMuseumStore((s) => s.fragmentsFound.includes(fragment))
  return (
    <PanelShell title={station === 'terminal' ? TERMINAL_HEADING[lang].title : t.stations[station].name} subtitle={station === 'terminal' ? TERMINAL_HEADING[lang].sub : undefined} icon={st.icon} onClose={closePanel} initial="[data-primary]" wide={station === 'terminal'}>
      <Game lang={lang} won={won} onWin={() => discoverFragment(fragment)} />
      {won && <Revealed id={fragment} />}
      {closeLabel && (
        <button type="button" onClick={closePanel} className={`mt-3 ${btnGhost}`}>
          {t.closePanel}
        </button>
      )}
    </PanelShell>
  )
}

export const WallPanel = () => <StationDialog station="wall" fragment="frag-wall" Game={WallGame} />
export const SalonPanel = () => <StationDialog station="salon" fragment="frag-salon" Game={SalonGame} />
export const TerminalPanel = () => <StationDialog station="terminal" fragment="frag-terminal" Game={TerminalGame} closeLabel={false} />
