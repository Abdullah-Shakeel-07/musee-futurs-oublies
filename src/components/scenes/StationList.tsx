import { STATIONS } from '../../data/stations'
import { useT } from '../../i18n'
import { openStation } from '../../lib/scenes'

/** 2D equivalent of the 3D stations: the same five objects as cards with buttons. */
export function StationList() {
  const t = useT()
  return (
    <section id="stations" tabIndex={-1} aria-labelledby="stations-title" className="mx-auto mb-8 max-w-3xl px-5 outline-none">
      <h2 id="stations-title" className="font-display mb-3 text-center text-lg font-bold text-white">
        {t.hallStations}
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {STATIONS.map((st) => (
          <li key={st.id} className="flex flex-col rounded-2xl border border-white/15 bg-white/[0.03] p-4">
            <p className="font-semibold text-white">
              <span aria-hidden="true">{st.icon} </span>
              {t.stations[st.id].name}
            </p>
            <p className="mt-1 flex-1 text-sm text-slate-300">{t.stations[st.id].desc}</p>
            <button
              type="button"
              onClick={() => openStation(st.id)}
              aria-label={`${t.stationOpen} : ${t.stations[st.id].name}`}
              className="mt-3 self-start rounded-full border border-white/40 px-4 py-1 text-sm font-semibold text-white hover:bg-white/10"
            >
              {t.stationOpen}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
