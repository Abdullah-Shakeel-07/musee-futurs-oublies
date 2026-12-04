import { KEYS, UI } from '../data/story'
import { useMuseumStore } from '../store/useMuseumStore'

/** The three memory keys as a small labelled card: dim until found. The only progress the visitor sees. */
export function KeysRow() {
  const lang = useMuseumStore((s) => s.language)
  const missions = useMuseumStore((s) => s.missions)
  const found = KEYS.filter((k) => missions[k.id]).length
  return (
    <div
      role="group"
      aria-label={UI.keysLabel[lang]}
      className="inline-flex items-center gap-3 rounded-xl border border-white/20 bg-night/70 px-3 py-1.5 backdrop-blur"
    >
      <span className="sr-only">{UI.keysCount(found)[lang]}</span>
      <span aria-hidden="true" className="text-[0.65rem] font-bold tracking-widest text-slate-300 uppercase">
        {UI.keysLabel[lang]}
      </span>
      <span aria-hidden="true" className="flex items-center gap-2 text-xl">
        {KEYS.map((k) => (
          <span
            key={k.id}
            title={k.label[lang]}
            className={missions[k.id] ? 'text-amber-300 drop-shadow-[0_0_8px_rgba(252,211,77,0.8)]' : 'text-white/25'}
          >
            {k.glyph}
          </span>
        ))}
      </span>
      <span aria-hidden="true" className="text-sm font-semibold text-white tabular-nums">
        {found}/{KEYS.length}
      </span>
    </div>
  )
}
