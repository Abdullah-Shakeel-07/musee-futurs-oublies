import { useId, useRef, type ReactNode } from 'react'
import { useModal } from '../../hooks/useModal'
import { useT } from '../../i18n'

/** Accessible dialog used by every panel: focus trap, Esc to close, focus returned. */
export function PanelShell({
  title,
  icon,
  onClose,
  children,
  initial,
}: {
  title: string
  icon?: string
  onClose: () => void
  children: ReactNode
  initial?: string
}) {
  const t = useT()
  const id = useId()
  const ref = useRef<HTMLDivElement>(null)
  useModal(ref, onClose, initial)
  return (
    <div
      className="fixed inset-0 z-[55] flex items-end justify-center bg-black/60 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        className="max-h-[88svh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/20 bg-night p-5 shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id={id} className="font-display text-lg font-bold text-white sm:text-xl">
            {icon && <span aria-hidden="true">{icon} </span>}
            {title}
          </h2>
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
