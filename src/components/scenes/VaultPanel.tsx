import { VaultPuzzle } from '../../games/VaultPuzzle'
import { useActiveScene } from '../../hooks/useActiveScene'
import { useT } from '../../i18n'
import { closePanel, goScene } from '../../lib/scenes'
import { useMuseumStore } from '../../store/useMuseumStore'
import { PanelShell } from './PanelShell'

/**
 * "Cyber Escape Challenge": the vault's mission (`src/games/VaultPuzzle.tsx`, 3 puzzles). Solving it
 * calls `onUnlock('puzzle')`, which plays the vault animation and gives the first fragment. The
 * visitor pass is the accessible way in. Opened again from the hall map, it is a replay.
 */
export interface VaultPanelProps {
  onUnlock: (method: 'pass' | 'puzzle') => void
}

export function VaultPanel({ onUnlock }: VaultPanelProps) {
  const t = useT()
  const unlocked = useMuseumStore((s) => s.vaultUnlocked)
  const lang = useMuseumStore((s) => s.language)
  const scene = useActiveScene()

  if (unlocked && scene === 'lobby') {
    return (
      <PanelShell title={t.cyberTitle} subtitle={t.vaultOpen} icon="🔓" onClose={closePanel} initial="[data-primary]">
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
  if (unlocked) {
    // reached from the hall map: replay the challenge, nothing is unlocked again
    return (
      <PanelShell title={t.cyberTitle} subtitle={t.cyberReplay} icon="🔐" onClose={closePanel} initial="[data-primary]">
        <VaultPuzzle lang={lang} replay onSolve={closePanel} />
      </PanelShell>
    )
  }
  return (
    <PanelShell title={t.cyberTitle} subtitle={t.cyberSub} icon="🔐" onClose={closePanel} initial="[data-primary]">
      <p className="leading-relaxed text-slate-100">{t.vaultText}</p>

      <VaultPuzzle lang={lang} onSolve={() => onUnlock('puzzle')} />

      <div className="mt-5 flex flex-col gap-2">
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
