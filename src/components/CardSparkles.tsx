import { motion } from 'framer-motion'
import { useMotionOff } from '../hooks/useMotionOff'

const SPARKS = ['✨', '🌟', '💫', '⭐', '✨', '💫', '🌠', '✨']

/** Light particles around a freshly donated card (2D view). */
export function CardSparkles() {
  const off = useMotionOff()
  if (off) return null
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {SPARKS.map((s, i) => (
        <motion.span
          key={i}
          className="absolute text-xl"
          style={{ left: `${6 + i * 12}%`, top: '50%' }}
          initial={{ opacity: 0, y: 0, scale: 0.4 }}
          animate={{ opacity: [0, 1, 0], y: [0, -50 - (i % 3) * 25, -110], scale: [0.4, 1.2, 0.8] }}
          transition={{ duration: 2.2, delay: i * 0.12, repeat: 1 }}
        >
          {s}
        </motion.span>
      ))}
    </div>
  )
}
