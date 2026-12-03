import type { ReactNode } from 'react'

/** Friendly empty state: an icon, a message and an optional action. */
export function EmptyState({
  icon = '🔭',
  message,
  actionLabel,
  onAction,
  children,
}: {
  icon?: string
  message: string
  actionLabel?: string
  onAction?: () => void
  children?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-white/20 px-6 py-10 text-center">
      <span aria-hidden="true" className="text-5xl">
        {icon}
      </span>
      <p className="max-w-sm text-slate-200">{message}</p>
      {children}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="rounded-full bg-memory px-5 py-2 text-sm font-semibold text-night hover:bg-white"
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}
