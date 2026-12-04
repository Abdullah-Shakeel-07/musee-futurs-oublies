import { EXHIBITS } from '../data/exhibits'
import { inHall } from '../data/hall'
import { useT } from '../i18n'
import { useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'
import { ExhibitCard } from './ExhibitCard'
import { EmptyState } from './EmptyState'
import { NowMarker } from './NowMarker'

export function Timeline() {
  const t = useT()
  const filter = useUiStore((s) => s.filter)
  const setFilter = useUiStore((s) => s.setFilter)
  const donated = useMuseumStore((s) => s.donated)

  const list = [...EXHIBITS, ...donated]
    .filter((e) => inHall(e.id))
    .filter((e) => filter === 'all' || e.room === filter)
    .sort((a, b) => a.year - b.year || a.id.localeCompare(b.id))
  const past = list.filter((e) => e.era === 'past')
  const future = list.filter((e) => e.era === 'future')

  const item = (e: (typeof list)[number]) => (
    <li key={e.id} className="relative pb-10 pl-12">
      <span
        aria-hidden="true"
        className={`absolute top-2 left-[19px] h-3.5 w-3.5 -translate-x-1/2 rounded-full ${
          e.era === 'past'
            ? 'bg-past shadow-[0_0_14px_3px_rgba(245,194,107,0.6)]'
            : 'bg-future shadow-[0_0_14px_3px_rgba(125,211,252,0.55)]'
        }`}
      />
      <ExhibitCard exhibit={e} />
    </li>
  )

  return (
    <section aria-label={t.timeline} className="mx-auto max-w-3xl px-5 pb-10">
      <div className="relative">
        <div
          aria-hidden="true"
          className="absolute top-0 bottom-0 left-[19px] w-0.5 -translate-x-1/2 bg-gradient-to-b from-past via-white/70 to-memory/10 shadow-[0_0_14px_2px_rgba(196,181,253,0.5)]"
        />
        <ol>
          {past.map(item)}
          <NowMarker />
          {future.map(item)}
        </ol>
        {list.length === 0 && (
          <EmptyState message={t.empty} actionLabel={t.emptyAction} onAction={() => setFilter('all')} />
        )}
      </div>
    </section>
  )
}
