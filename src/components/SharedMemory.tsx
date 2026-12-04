import { useT } from '../i18n'
import { useSharedMemory } from '../lib/sharedMemory'

/** "Shared memory (site + terminal): X%" for one future exhibit. Hidden if the API fails. */
export function SharedMemoryLine({ id }: { id: string }) {
  const t = useT()
  const { show, memory } = useSharedMemory()
  const value = memory[id]
  if (!show || typeof value !== 'number') return null
  return (
    <p className="mt-1.5 text-xs text-slate-300" data-testid="shared-memory">
      <span aria-hidden="true">🖥️ </span>
      {t.sharedMemory(value)}
    </p>
  )
}

/** Global average and the number of restorations made from a terminal. Hidden if the API fails. */
export function SharedMemorySummary({ className = '' }: { className?: string }) {
  const t = useT()
  const { show, average, restores } = useSharedMemory()
  if (!show) return null
  return (
    <p className={`text-xs text-slate-300 ${className}`}>
      <span aria-hidden="true">🖥️ </span>
      {t.sharedAvg(average)} · {t.sharedRestores(restores)}
    </p>
  )
}
