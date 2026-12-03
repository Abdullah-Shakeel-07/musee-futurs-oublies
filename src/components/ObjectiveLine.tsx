import { useT } from '../i18n'
import { useObjective } from '../lib/progress'

/** One sentence that always says what to do next (hidden when there is nothing to say). */
export function ObjectiveLine({ className = '' }: { className?: string }) {
  const t = useT()
  const text = useObjective()
  if (!text) return null
  return (
    <p className={`rounded-full border border-future/40 bg-night/70 px-4 py-1 text-center text-sm text-white ${className}`}>
      <span className="font-semibold text-future">{t.objectiveLabel} : </span>
      {text}
    </p>
  )
}
