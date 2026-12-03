import { AnimatePresence, motion } from 'framer-motion'
import { useT } from '../i18n'
import { useUiStore } from '../store/useUiStore'

export function NowMarker() {
  const t = useT()
  const pulse = useUiStore((s) => s.portalPulse)
  return (
    <li id="now-marker" tabIndex={-1} className="relative py-6 pl-12 outline-none">
      <span
        aria-hidden="true"
        className="absolute top-1/2 left-[19px] h-5 w-5 -translate-x-1/2 -translate-y-1/2 animate-pulse rounded-full bg-white shadow-[0_0_24px_8px_rgba(255,255,255,0.55)]"
      />
      <div className="relative rounded-xl border border-dashed border-white/40 bg-white/5 px-4 py-3 text-center">
        <p className="text-lg font-bold text-white">{t.nowTitle}</p>
        <p className="text-sm text-slate-300">{t.nowSub}</p>
        {/* the tour crossing the portal makes the marker flare up */}
        <AnimatePresence>
          {pulse > 0 && (
            <motion.span
              key={pulse}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-xl bg-white/50 ring-4 ring-memory"
              initial={{ opacity: 0.9, scale: 1 }}
              animate={{ opacity: 0, scale: 1.12 }}
              transition={{ duration: 1.4 }}
            />
          )}
        </AnimatePresence>
      </div>
    </li>
  )
}
