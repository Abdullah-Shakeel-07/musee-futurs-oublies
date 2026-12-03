import { useT } from '../i18n'
import { ROOM_COLORS } from '../three/layout'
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

export function RoomFilters({ compact = false }: { compact?: boolean }) {
  const t = useT()
  const filter = useUiStore((s) => s.filter)
  const setFilter = useUiStore((s) => s.setFilter)

  return (
    <nav aria-label={t.filters} className={`mx-auto max-w-3xl px-4 ${compact ? 'py-2' : 'px-5 py-6'}`}>
      <ul className={`flex gap-2 ${compact ? 'flex-nowrap justify-start overflow-x-auto [scrollbar-width:none] sm:flex-wrap sm:justify-center [&::-webkit-scrollbar]:hidden' : 'flex-wrap justify-center'}`}>
        {ROOMS.map((r) => (
          <li key={r} className="shrink-0">
            <button
              type="button"
              aria-pressed={filter === r}
              onClick={() => setFilter(r)}
              className={`rounded-full border border-white/25 text-sm font-medium text-slate-200 transition-colors hover:bg-white/10 aria-pressed:border-memory aria-pressed:bg-memory aria-pressed:text-night ${compact ? 'bg-night/60 px-3 py-1' : 'px-4 py-2'}`}
            >
              <span aria-hidden="true" className="mr-1.5">{ICONS[r]}</span>
              {r === 'all' ? t.all : t.rooms[r]}
              {r !== 'all' && (
                <span
                  aria-hidden="true"
                  className="ml-2 inline-block h-2 w-2 rounded-full"
                  style={{ background: ROOM_COLORS[r] }}
                />
              )}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}
