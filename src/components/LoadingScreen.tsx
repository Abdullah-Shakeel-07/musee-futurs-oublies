import { useT } from '../i18n'

export function LoadingScreen() {
  const t = useT()
  return (
    <div
      role="status"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 bg-night text-center"
    >
      <div aria-hidden="true" className="relative h-32 w-32">
        <div className="absolute inset-0 animate-spin rounded-full border-4 border-memory/70 border-t-transparent shadow-[0_0_60px_10px_rgba(196,181,253,0.45)] [animation-duration:2.4s]" />
        <div className="absolute inset-5 animate-pulse rounded-full bg-gradient-to-br from-future/60 to-memory/60 blur-sm" />
      </div>
      <p className="text-xl font-semibold tracking-wide text-white">{t.loading}</p>
    </div>
  )
}
