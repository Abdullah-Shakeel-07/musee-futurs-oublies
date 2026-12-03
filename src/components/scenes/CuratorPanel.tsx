import { useState } from 'react'
import { CuratorChat } from '../../games/CuratorChat'
import { useT } from '../../i18n'
import { useMuseumStore } from '../../store/useMuseumStore'
import { closePanel } from '../../lib/scenes'
import { useExitOpen } from '../../lib/progress'
import { PanelShell } from './PanelShell'

/** The AI chat (Copilote Responsable) lives in `src/games/CuratorChat.tsx`. */
export function CuratorPanel() {
  const t = useT()
  const lang = useMuseumStore((s) => s.language)
  const exitOpen = useExitOpen()
  const lines = exitOpen ? t.curatorHallOpen : t.curatorHallClosed
  const [i, setI] = useState(0)
  const last = i === lines.length - 1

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
        <CuratorChat lang={lang} />
      </div>
    </PanelShell>
  )
}
