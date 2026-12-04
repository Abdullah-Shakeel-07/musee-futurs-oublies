import { motion } from 'framer-motion'

/** ÉCHO's body: a dark metallic ring, a glowing cyan core and a few lines of light (original drawing). */
export function EchoGlyph({ size = 56, pulse = false, still = false }: { size?: number; pulse?: boolean; still?: boolean }) {
  const anim = pulse && !still
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="echo-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#7dd3fc" />
          <stop offset="100%" stopColor="#0e7490" stopOpacity="0.2" />
        </radialGradient>
        <linearGradient id="echo-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="50%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="29" fill="#050816" stroke="url(#echo-ring)" strokeWidth="5" />
      <circle cx="32" cy="32" r="22" fill="none" stroke="#7dd3fc" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="3 5" />
      {/* lines of light */}
      <path d="M10 32h8M46 32h8M32 10v8M32 46v8" stroke="#7dd3fc" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.8" />
      <path d="M17 17l4 4M43 43l4 4" stroke="#c4b5fd" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.7" />
      <motion.circle
        cx="32"
        cy="32"
        r="9"
        fill="url(#echo-core)"
        style={{ transformOrigin: '32px 32px', filter: 'drop-shadow(0 0 6px #7dd3fc)' }}
        animate={anim ? { scale: [1, 1.35, 1], opacity: [0.85, 1, 0.85] } : { scale: 1, opacity: pulse ? 1 : 0.9 }}
        transition={anim ? { duration: 1.4, repeat: Infinity, ease: 'easeInOut' } : { duration: 0 }}
      />
    </svg>
  )
}
