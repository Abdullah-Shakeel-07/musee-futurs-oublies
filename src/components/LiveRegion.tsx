import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useUiStore } from '../store/useUiStore'

/** Screen-reader announcements, plus a short visible toast for sighted users. */
export function LiveRegion() {
  const message = useUiStore((s) => s.announcement)
  const quiet = useUiStore((s) => s.quiet)
  const view = useUiStore((s) => s.view)
  // ÉCHO's sheet / a dialog fills the bottom of the screen: the toast moves to the top so it never covers them
  const top = useUiStore((s) => s.echoOpen || s.panel !== null)
  // Toast is hidden once the timer for *this* message has elapsed
  const [hiddenMessage, setHiddenMessage] = useState('')
  const visible = message !== '' && !quiet && message !== hiddenMessage

  useEffect(() => {
    if (!message) return
    const id = window.setTimeout(() => setHiddenMessage(message), 2800)
    return () => window.clearTimeout(id)
  }, [message])

  return (
    <>
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {message}
      </div>
      <AnimatePresence>
        {visible && (
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`pointer-events-none fixed inset-x-4 ${top ? 'top-16' : view === '3d' ? 'bottom-28' : 'bottom-4'} z-[70] mx-auto max-w-md rounded-xl border border-memory/50 bg-ink px-4 py-3 text-center text-sm font-medium text-white shadow-xl`}
          >
            {message.replace('\u200B', '')}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
