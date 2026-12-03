import { lazy, Suspense, useEffect } from 'react'
import { MotionConfig } from 'framer-motion'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { LiveRegion } from './components/LiveRegion'
import { LoadingScreen } from './components/LoadingScreen'
import { MemoryMeter } from './components/MemoryMeter'
import { RoomFilters } from './components/RoomFilters'
import { Timeline } from './components/Timeline'
import { useMotionOff } from './hooks/useMotionOff'
import { useT } from './i18n'
import { useMuseumStore } from './store/useMuseumStore'
import { useUiStore } from './store/useUiStore'

// three.js is only downloaded when the 3D museum is shown
const MuseumScene = lazy(() => import('./three/MuseumScene'))

const DECAY_INTERVAL_MS = 30_000

function App() {
  const t = useT()
  const off = useMotionOff()
  const view = useUiStore((s) => s.view)
  const language = useMuseumStore((s) => s.language)
  const readableMode = useMuseumStore((s) => s.readableMode)
  const decay = useMuseumStore((s) => s.decay)

  useEffect(() => {
    const root = document.documentElement
    root.lang = language
    root.dataset.readable = String(readableMode)
    root.dataset.reducedMotion = String(off)
    document.title = t.title
  }, [language, readableMode, off, t.title])

  // The 3D museum fills the screen: no page scrolling behind it
  useEffect(() => {
    document.body.style.overflow = view === '3d' ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [view])

  // Time is running out: memories fade every 30 seconds
  useEffect(() => {
    const id = window.setInterval(decay, DECAY_INTERVAL_MS)
    return () => window.clearInterval(id)
  }, [decay])

  return (
    <MotionConfig reducedMotion={off ? 'always' : 'user'}>
      {view === '3d' ? (
        <Suspense fallback={<LoadingScreen />}>
          <MuseumScene />
        </Suspense>
      ) : (
        <>
          <a
            href="#main"
            className="sr-only z-50 rounded bg-white px-4 py-2 font-semibold text-night focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
          >
            {t.skip}
          </a>
          <Header />
          <MemoryMeter />
          <main id="main" tabIndex={-1} className="outline-none">
            <RoomFilters />
            <Timeline />
          </main>
          <Footer />
        </>
      )}
      <LiveRegion />
    </MotionConfig>
  )
}

export default App
