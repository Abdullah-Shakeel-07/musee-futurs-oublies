import { useFragments } from '../lib/progress'
import { fragmentColor } from '../lib/archive'
import { useT } from '../i18n'
import { useMuseumStore } from '../store/useMuseumStore'

const ICON: Record<string, string> = {
  'frag-vault': '🔐',
  'frag-gallery': '🖼️',
  'frag-wall': '🧱',
  'frag-salon': '🎰',
  'frag-terminal': '💻',
}

/**
 * The goal at a glance, like a game hotbar: one slot per memory fragment (lit when found)
 * and the memory-chip balance. Replaces the counters that used to be spread over the screen.
 */
export function Hotbar({ chips = true }: { chips?: boolean }) {
  const t = useT()
  const lang = useMuseumStore((s) => s.language)
  const balance = useMuseumStore((s) => s.chips)
  const { list, count, total } = useFragments()
  return (
    <div className="mc-panel pointer-events-auto flex items-center gap-2 px-2 py-1.5">
      <ul aria-label={t.fragmentsCount(count, total)} className="flex items-center gap-1">
        {list.map(({ fragment, found }) => (
          <li
            key={fragment.id}
            className="mc-slot"
            title={found ? fragment.title[lang] : t.hotbarLocked}
            style={found ? { borderColor: fragmentColor(fragment.id), boxShadow: `0 0 10px ${fragmentColor(fragment.id)}88` } : undefined}
          >
            <span aria-hidden="true" className={found ? '' : 'opacity-25 grayscale'}>
              {found ? ICON[fragment.id] ?? '✦' : '?'}
            </span>
            <span className="sr-only">{found ? fragment.title[lang] : t.hotbarLocked}</span>
          </li>
        ))}
      </ul>
      {chips && (
        <span className="font-pixel flex items-center gap-1 pl-1 text-[10px] text-amber-200" title={t.chipsLabel(balance)}>
          <span aria-hidden="true">🪙</span>
          <span aria-hidden="true">{balance}</span>
          <span className="sr-only">{t.chipsLabel(balance)}</span>
        </span>
      )}
    </div>
  )
}
