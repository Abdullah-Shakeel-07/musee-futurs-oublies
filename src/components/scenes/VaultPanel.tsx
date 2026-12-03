import { useT } from '../../i18n'
import { closePanel, goScene } from '../../lib/scenes'
import { useMuseumStore } from '../../store/useMuseumStore'
import { PanelShell } from './PanelShell'

/**
 * TODO-CHALLENGE: Cyber Escape
 * ----------------------------
 * The vault currently opens with a demo button or the visitor pass. The Cyber Escape puzzles
 * go where the marked slot is below: when the visitor solves them, call `onUnlock('puzzle')`.
 * `onUnlock` plays the vault animation, sets `vaultUnlocked` in the store and enters the hall.
 */
export interface VaultPanelProps {
  onUnlock: (method: 'demo' | 'pass' | 'puzzle') => void
}

export function VaultPanel({ onUnlock }: VaultPanelProps) {
  const t = useT()
  const unlocked = useMuseumStore((s) => s.vaultUnlocked)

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

      {/* TODO-CHALLENGE: Cyber Escape — mount the puzzles here (call onUnlock('puzzle') when solved) */}
      <div data-slot="cyber-escape" />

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
