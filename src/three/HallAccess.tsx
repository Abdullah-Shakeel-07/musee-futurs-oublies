import { STATIONS } from '../data/stations'
import { useT } from '../i18n'
import { leaveMuseum, openStation } from '../lib/scenes'
import { useExitOpen } from '../lib/progress'
import { useUiStore } from '../store/useUiStore'
import { flyToStation } from './nav'

const reveal =
  'sr-only focus:not-sr-only focus:fixed focus:bottom-28 focus:left-1/2 focus:z-30 focus:max-w-[90vw] focus:-translate-x-1/2 focus:rounded-full focus:bg-white focus:px-5 focus:py-2.5 focus:text-center focus:font-semibold focus:text-night focus:shadow-xl'

/** Keyboard & screen-reader access to the hall's stations and the exit portal (before the exhibit list in Tab order). */
export function HallAccess() {
  const t = useT()
  const exitOpen = useExitOpen()
  return (
    <ul aria-label={t.hallStations}>
      {STATIONS.map((st) => (
        <li key={st.id}>
          <button
            type="button"
            aria-label={`${t.stations[st.id].name}. ${t.stations[st.id].desc}`}
            className={reveal}
            onFocus={() => {
              if (!useUiStore.getState().tourActive) flyToStation(st.id)
            }}
            onClick={() => openStation(st.id)}
          >
            {st.icon} {t.stations[st.id].name}
          </button>
        </li>
      ))}
      <li>
        <button type="button" aria-disabled={!exitOpen} className={reveal} onClick={leaveMuseum}>
          🌌 {exitOpen ? t.exitHallLabel : `${t.exitLabel} — ${t.missionTodo}`}
        </button>
      </li>
    </ul>
  )
}
