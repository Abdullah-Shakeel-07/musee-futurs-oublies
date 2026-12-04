import { useId, useRef, type ReactNode } from 'react'
import { useModal } from '../../hooks/useModal'
import { useT } from '../../i18n'
import { useUiStore } from '../../store/useUiStore'

/** Accessible dialog used by every panel: focus trap, Esc to close, focus returned. */
export function PanelShell({
  title,
  icon,
  onClose,
  children,
  initial,
  isEcho = false,
  wide = false,
  subtitle,
}: {
  title: string
  icon?: string
  onClose: () => void
  children: ReactNode
  initial?: string
  /** ÉCHO's own dialog (it may open on top of a game dialog, which is then suspended) */
  isEcho?: boolean
  /** roomier dialog (the terminal needs 80 columns) */
  wide?: boolean
  /** small line under the title */
  subtitle?: string
}) {
  const t = useT()
  const id = useId()
  const ref = useRef<HTMLDivElement>(null)
  // a game dialog stays mounted (its state is kept) while ÉCHO is open on top of it
  const suspended = useUiStore((u) => u.echoOpen) && !isEcho
  useModal(ref, onClose, initial, !suspended)
  return (
    <div
      style={suspended ? { display: 'none' } : undefined}
      className="fixed inset-0 z-[55] flex items-end justify-center bg-black/60 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        className={`max-h-[88svh] w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} overflow-y-auto rounded-t-3xl border border-white/20 bg-night p-5 shadow-2xl sm:rounded-3xl`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id={id} className="font-display text-lg font-bold text-white sm:text-xl">
              {icon && <span aria-hidden="true">{icon} </span>}
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-xs text-slate-300 sm:text-sm">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-full border border-white/30 px-4 py-1.5 text-sm text-white hover:bg-white/10"
          >
            ✕ {t.closePanel}
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  )
}
