import { useEffect, useState } from 'react'
import { useT } from '../../i18n'
import { closePanel } from '../../lib/scenes'
import { useExitOpen } from '../../lib/progress'
import { useActiveScene } from '../../hooks/useActiveScene'
import { useMuseumStore } from '../../store/useMuseumStore'
import { PanelShell } from './PanelShell'

/**
 * TODO-CHALLENGE: Copilote Responsable
 * ------------------------------------
 * The Curator's scripted dialogue below is a placeholder. Connect the AI chat here:
 * `onAsk` will receive the visitor's question and resolve with the Curator's answer, which
 * should be appended to this panel (and announced through the aria-live region).
 * Then enable the "Poser une question" button instead of the disabled placeholder.
 */
export interface CuratorPanelProps {
  onAsk?: (question: string) => Promise<string>
}

export function CuratorPanel(_props: CuratorPanelProps) {
  const t = useT()
  const scene = useActiveScene()
  const exitOpen = useExitOpen()
  const lines = scene === 'lobby' ? t.curatorLobby : exitOpen ? t.curatorHallOpen : t.curatorHallClosed
  const [i, setI] = useState(0)
  const last = i === lines.length - 1

  // "Talk to the Curator": done once the visitor has heard everything
  useEffect(() => {
    if (last) useMuseumStore.getState().completeMission('curator')
  }, [last])

  return (
    <PanelShell title={t.curatorName} icon="🔮" onClose={closePanel} initial="[data-primary]">
      <p className="sr-only">{t.curatorLine(i + 1, lines.length)}</p>
      <p aria-live="polite" className="min-h-24 rounded-2xl border border-memory/30 bg-memory/10 p-4 text-base leading-relaxed text-white">
        {lines[i]}
      </p>
      <div className="mt-4 flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={i === 0}
          onClick={() => setI(i - 1)}
          className="rounded-full border border-white/30 px-4 py-1.5 text-sm text-white hover:bg-white/10 disabled:opacity-30"
        >
          ← {t.curatorPrev}
        </button>
        <span aria-hidden="true" className="text-xs text-slate-300">
          {i + 1} / {lines.length}
        </span>
        <button
          type="button"
          data-primary
          onClick={() => (last ? closePanel() : setI(i + 1))}
          className="rounded-full bg-memory px-5 py-1.5 text-sm font-semibold text-night hover:bg-white"
        >
          {last ? t.curatorFinish : `${t.curatorNext} →`}
        </button>
      </div>
      <div className="mt-4 border-t border-white/10 pt-3">
        {/* TODO-CHALLENGE: Copilote Responsable — replace this disabled button with the chat input */}
        <button
          type="button"
          disabled
          aria-disabled="true"
          className="w-full cursor-not-allowed rounded-full border border-dashed border-white/25 px-4 py-2 text-sm text-slate-400"
        >
          💬 {t.askQuestion} · {t.comingSoon}
        </button>
      </div>
    </PanelShell>
  )
}
