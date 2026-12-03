import { useT } from '../i18n'

export function NowMarker() {
  const t = useT()
  return (
    <li className="relative py-6 pl-12">
      <span
        aria-hidden="true"
        className="absolute top-1/2 left-[19px] h-5 w-5 -translate-x-1/2 -translate-y-1/2 animate-pulse rounded-full bg-white shadow-[0_0_24px_8px_rgba(255,255,255,0.55)]"
      />
      <div className="rounded-xl border border-dashed border-white/40 bg-white/5 px-4 py-3 text-center">
        <p className="text-lg font-bold text-white">{t.nowTitle}</p>
        <p className="text-sm text-slate-300">{t.nowSub}</p>
      </div>
    </li>
  )
}
