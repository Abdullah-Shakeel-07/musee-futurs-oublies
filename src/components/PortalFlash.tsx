import { AnimatePresence, motion } from 'framer-motion'
import { useMotionOff } from '../hooks/useMotionOff'
import { useUiStore } from '../store/useUiStore'

/** Full-screen flash when the guided tour crosses the 2026 portal. */
export function PortalFlash() {
  const pulse = useUiStore((s) => s.portalPulse)
  const off = useMotionOff()
  return (
    <AnimatePresence>
      {pulse > 0 && !off && (
        <motion.div
          key={pulse}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[45] bg-[radial-gradient(circle,rgba(255,255,255,0.95),rgba(160,130,255,0.55)_40%,transparent_72%)]"
          initial={{ opacity: 0.95, scale: 0.4 }}
          animate={{ opacity: 0, scale: 2.4 }}
          transition={{ duration: 1.5, ease: 'easeOut' }}
        />
      )}
    </AnimatePresence>
  )
}
