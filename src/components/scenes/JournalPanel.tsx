import { useEffect } from 'react'
import { useT } from '../../i18n'
import { closePanel } from '../../lib/scenes'
import { useExitOpen, useFragments } from '../../lib/progress'
import { useMuseumStore } from '../../store/useMuseumStore'
import { useUiStore } from '../../store/useUiStore'
import { SharedMemorySummary } from '../SharedMemory'
import { PanelShell } from './PanelShell'

/** The Journal: every fragment found (title + plain explanation) and where the rest can be found. */
export function JournalPanel() {
  const t = useT()
  const lang = useMuseumStore((s) => s.language)
  const { list, count, total } = useFragments()
  const open = useExitOpen()
  const focusId = useUiStore((s) => s.journalFocusId)
  useEffect(() => {
    if (focusId) document.getElementById(`journal-${focusId}`)?.scrollIntoView({ block: 'center' })
    return () => useUiStore.setState({ journalFocusId: null })
  }, [focusId])
  const remaining = list.filter((f) => !f.found)
  const places = remaining.map((f) => t.fragSources[f.fragment.source]).join(', ')
  return (
    <PanelShell title={t.journalTitle} icon="📓" onClose={closePanel}>
      <p className="text-sm text-slate-200">{t.fragProgress(count, total)}</p>
      <div
        role="progressbar"
        aria-label={t.journalTitle}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={count}
        className="mt-2 h-3 overflow-hidden rounded-full bg-white/10"
      >
        <div className="h-full rounded-full bg-gradient-to-r from-memory to-future" style={{ width: `${(count / total) * 100}%` }} />
      </div>
      <SharedMemorySummary className="mt-2" />
      {count === 0 && <p className="mt-3 text-sm text-slate-300">{t.journalEmpty}</p>}
      <ul className="mt-4 space-y-2">
        {list.map(({ fragment, found }) =>
          found ? (
            <li key={fragment.id} id={`journal-${fragment.id}`} className={`rounded-xl border border-emerald-400/50 bg-emerald-400/10 p-3 ${focusId === fragment.id ? 'ring-2 ring-future' : ''}`}>
              <p className="font-semibold text-white">✦ {fragment.title[lang]}</p>
              <p className="mt-1 text-sm text-slate-100">{fragment.simpleExplanation[lang]}</p>
            </li>
          ) : (
            <li key={fragment.id} className="rounded-xl border border-dashed border-white/20 p-3 text-sm text-slate-300">
              {fragment.id === 'frag-terminal' ? t.journalSecret : `??? — ${t.fragSources[fragment.source]}`}
              {fragment.id === 'frag-terminal' && <span className="sr-only"> ({t.journalOptional})</span>}
            </li>
          ),
        )}
      </ul>
      <p className="mt-4 text-sm text-memory">{open ? t.objArchive : places ? t.journalRemaining(places) : t.journalAll}</p>
    </PanelShell>
  )
}
