import { VaultPuzzle } from '../../games/VaultPuzzle'
import { useT } from '../../i18n'
import { closePanel, goScene } from '../../lib/scenes'
import { useMuseumStore } from '../../store/useMuseumStore'
import { PanelShell } from './PanelShell'

/** The Cyber Escape puzzle lives in `src/games/VaultPuzzle.tsx`; solving it calls `onUnlock('puzzle')`. */
export interface VaultPanelProps {
  onUnlock: (method: 'demo' | 'pass' | 'puzzle') => void
}

export function VaultPanel({ onUnlock }: VaultPanelProps) {
  const t = useT()
  const unlocked = useMuseumStore((s) => s.vaultUnlocked)
  const lang = useMuseumStore((s) => s.language)

  if (unlocked) {
    return (
      <PanelShell title={t.vaultOpen} icon="🔓" onClose={closePanel} initial="[data-primary]">
        <button
          type="button"
          data-primary
          onClick={() => goScene('hall', 'light')}
          className="w-full rounded-full bg-memory px-6 py-2.5 font-bold text-night hover:bg-white"
        >
          {t.enterHall} →
        </button>
      </PanelShell>
    )
  }
  return (
    <PanelShell title={t.vaultTitle} icon="🔒" onClose={closePanel} initial="[data-primary]">
      {/* decorative lock rings */}
      <div aria-hidden="true" className="mx-auto mb-4 grid h-28 w-28 place-items-center rounded-full border-4 border-rose-400/70 shadow-[0_0_30px_rgba(255,107,154,0.4)]">
        <div className="grid h-20 w-20 place-items-center rounded-full border-4 border-dashed border-memory/70 motion-safe:animate-[spin_12s_linear_infinite]">
          <div className="h-9 w-9 rounded-full border-4 border-rose-300/80" />
        </div>
      </div>
      <p className="leading-relaxed text-slate-100">{t.vaultText}</p>

      <VaultPuzzle lang={lang} onSolve={() => onUnlock('puzzle')} />

      <div className="mt-5 flex flex-col gap-2">
        <button
          type="button"
          data-primary
          onClick={() => onUnlock('demo')}
          className="rounded-full bg-memory px-6 py-2.5 font-bold text-night hover:bg-white"
        >
          🔑 {t.vaultUnlockDemo}
        </button>
        <button
          type="button"
          onClick={() => onUnlock('pass')}
          className="rounded-full border border-white/40 px-6 py-2 font-semibold text-white hover:bg-white/10"
        >
          🎫 {t.vaultPass}
        </button>
        <p className="text-center text-xs text-slate-300">{t.vaultPassHint}</p>
      </div>
    </PanelShell>
  )
}
