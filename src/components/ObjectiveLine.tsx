import { useActiveScene } from '../hooks/useActiveScene'
import { useT } from '../i18n'
import { CONNECTIONS_NEEDED } from '../lib/fragments'
import { useObjective } from '../lib/progress'
import { useMuseumStore } from '../store/useMuseumStore'

/** One sentence that always says what to do next, plus the Connections counter in the hall. */
export function ObjectiveLine({ className = '', compact = false }: { className?: string; compact?: boolean }) {
  const t = useT()
  const text = useObjective()
  const scene = useActiveScene()
  const connections = useMuseumStore((s) => s.connections.length)
  const done = connections >= CONNECTIONS_NEEDED
  if (!text) return null
  const pill = 'rounded-full border bg-night/70 px-4 py-1 text-center text-sm text-white'
  return (
    <div className={`flex flex-wrap items-center justify-center gap-2 ${className}`}>
      <p className={`${pill} border-future/40`}>
        <span className="font-semibold text-future">{t.objectiveLabel} : </span>
        {text}
      </p>
      {scene === 'hall' && !compact && (
        <p className={`${pill} ${done ? 'border-emerald-400/60' : 'border-memory/40'}`}>
          <span aria-hidden="true">🔗 </span>
          {done ? t.connectionsDone : t.connectionsLabel(Math.min(connections, CONNECTIONS_NEEDED), CONNECTIONS_NEEDED)}
        </p>
      )}
    </div>
  )
}
