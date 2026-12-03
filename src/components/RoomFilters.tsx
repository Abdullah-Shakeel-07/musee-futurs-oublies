import { useT } from '../i18n'
import { useUiStore, type RoomFilter } from '../store/useUiStore'

const ROOMS: RoomFilter[] = ['all', 'health', 'space', 'planet', 'digital', 'society']
const ICONS: Record<RoomFilter, string> = {
  all: '🏛️',
  health: '🧬',
  space: '🚀',
  planet: '🌍',
  digital: '💻',
  society: '🤝',
}

export function RoomFilters() {
  const t = useT()
  const filter = useUiStore((s) => s.filter)
  const setFilter = useUiStore((s) => s.setFilter)

  return (
    <nav aria-label={t.filters} className="mx-auto max-w-3xl px-5 py-6">
      <ul className="flex flex-wrap justify-center gap-2">
        {ROOMS.map((r) => (
          <li key={r}>
            <button
              type="button"
              aria-pressed={filter === r}
              onClick={() => setFilter(r)}
              className="rounded-full border border-white/25 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-white/10 aria-pressed:border-memory aria-pressed:bg-memory aria-pressed:text-night"
            >
              <span aria-hidden="true" className="mr-1.5">{ICONS[r]}</span>
              {r === 'all' ? t.all : t.rooms[r]}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}
