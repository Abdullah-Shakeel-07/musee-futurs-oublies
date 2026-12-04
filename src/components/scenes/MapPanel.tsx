import { STATIONS } from '../../data/stations'
import { useT } from '../../i18n'
import { closePanel, jumpTo, leaveMuseum, openStation } from '../../lib/scenes'
import { useExitOpen } from '../../lib/progress'
import { useUiStore } from '../../store/useUiStore'
import { PanelShell } from './PanelShell'

/** "Plan du musée": every station and the gallery, reachable by keyboard. */
export function MapPanel() {
  const t = useT()
  const exitOpen = useExitOpen()
  const row = 'flex items-center justify-between gap-3 rounded-xl border border-white/15 px-3 py-2'
  const go = 'shrink-0 rounded-full border border-white/40 px-4 py-1 text-sm font-semibold text-white hover:bg-white/10'
  const gallery: ['plaza' | 'start' | 'now' | 'end', string, string][] = [
    ['plaza', '🏛️', t.sceneNames.hall],
    ['start', '🟠', t.mapStart],
    ['now', '⚪', t.mapNow],
    ['end', '🟣', t.mapEnd],
  ]
  return (
    <PanelShell title={t.mapTitle} icon="🗺️" onClose={closePanel} initial="[data-first]">
      <h3 className="text-xs font-semibold tracking-widest text-memory uppercase">{t.hallStations}</h3>
      <ul className="mt-2 space-y-2">
        <li className={row}>
          <span>
            <span aria-hidden="true">🔐 </span>
            {t.mapCyber}
          </span>
          <button
            type="button"
            data-first
            className={go}
            onClick={() => useUiStore.getState().setPanel('vault')}
            aria-label={`${t.mapJump} : ${t.cyberTitle}`}
          >
            {t.mapJump}
          </button>
        </li>
        {STATIONS.map((s) => (
          <li key={s.id} className={row}>
            <span>
              <span aria-hidden="true">{s.icon} </span>
              {t.stations[s.id].name}
            </span>
            <button
              type="button"
              className={go}
              onClick={() => openStation(s.id)}
              aria-label={`${t.mapJump} : ${t.stations[s.id].name}`}
            >
              {t.mapJump}
            </button>
          </li>
        ))}
      </ul>
      <h3 className="mt-5 text-xs font-semibold tracking-widest text-memory uppercase">{t.mapGallery}</h3>
      <ul className="mt-2 space-y-2">
        {gallery.map(([kind, icon, label]) => (
          <li key={kind} className={row}>
            <span>
              <span aria-hidden="true">{icon} </span>
              {label}
            </span>
            <button type="button" className={go} onClick={() => jumpTo(kind)} aria-label={`${t.mapJump} : ${label}`}>
              {t.mapJump}
            </button>
          </li>
        ))}
        <li className={row}>
          <span>
            <span aria-hidden="true">🌌 </span>
            {t.mapExit} {exitOpen ? '✓' : '🔒'}
          </span>
          <button
            type="button"
            className={go}
            aria-disabled={!exitOpen}
            onClick={() => {
              if (exitOpen) closePanel()
              leaveMuseum() // announces that the portal is still closed when it is
            }}
          >
            {exitOpen ? t.exitEnter : t.mapJump}
          </button>
        </li>
      </ul>
    </PanelShell>
  )
}
