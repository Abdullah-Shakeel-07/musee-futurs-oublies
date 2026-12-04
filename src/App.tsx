import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { DonateButton, ExitButton, JournalButton, MapButton, TourButton } from './components/ActionButtons'
import { EchoHost } from './components/echo/EchoHost'
import { EchoAbout } from './components/EchoAbout'
import { DonateModal } from './components/DonateModal'
import { Footer } from './components/Footer'
import { GlNotice } from './components/GlNotice'
import { Header } from './components/Header'
import { LiveRegion } from './components/LiveRegion'
import { LoadingScreen } from './components/LoadingScreen'
import { MemoryMeter } from './components/MemoryMeter'
import { ObjectiveLine } from './components/ObjectiveLine'
import { NotFound } from './components/NotFound'
import { Onboarding } from './components/Onboarding'
import { PortalFlash } from './components/PortalFlash'
import { ProfileGate } from './components/ProfileGate'
import { RoomFilters } from './components/RoomFilters'
import { SearchBox } from './components/SearchBox'
import { SettingsPanel } from './components/SettingsPanel'
import { Timeline } from './components/Timeline'
import { TourBar } from './components/TourBar'
import { EntranceUI } from './components/scenes/EntranceUI'
import { LobbyUI } from './components/scenes/LobbyUI'
import { FragmentFlash } from './components/scenes/FragmentFlash'
import { ArchiveUI } from './components/scenes/ArchiveUI'
import { OutroUI } from './components/scenes/OutroUI'
import { PanelHost } from './components/scenes/PanelHost'
import { SceneFade } from './components/scenes/SceneFade'
import { StairsUI } from './components/scenes/StairsUI'
import { StationList } from './components/scenes/StationList'
import { useActiveScene } from './hooks/useActiveScene'
import { useDeepLink } from './hooks/useDeepLink'
import { useMotionOff } from './hooks/useMotionOff'
import { useTimeSpent } from './hooks/useTimeSpent'
import { useT } from './i18n'
import { useFragmentWatcher } from './lib/fragments'
import { useJourneyTracker } from './lib/journey'
import { useMuseumStore } from './store/useMuseumStore'
import { fallbackTo2d, useUiStore } from './store/useUiStore'

// three.js is only downloaded when the 3D museum is shown
const MuseumScene = lazy(() => import('./three/MuseumScene'))

const DECAY_INTERVAL_MS = 30_000

/** The 3D view (or its download) failed: fall back to the 2D view with an explanation, never a blank page. */
class View3dBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    fallbackTo2d()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

/** The main hall in the accessible view: same exhibits, stations and missions as the 3D hall. */
function HallPage2D() {
  const t = useT()
  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded bg-white px-4 py-2 font-semibold text-night focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {t.skip}
      </a>
      <Header />
      <MemoryMeter />
      <div className="mx-auto mb-3 flex max-w-3xl justify-center px-5">
        <ObjectiveLine />
      </div>
      <main id="main" tabIndex={-1} className="outline-none">
        <RoomFilters />
        <div className="mx-auto -mt-2 mb-6 flex max-w-3xl flex-wrap items-center justify-center gap-2 px-5">
          <SearchBox className="w-full max-w-xs" />
          <TourButton />
          <DonateButton />
          <MapButton />
          <JournalButton />
          <ExitButton />
        </div>
        <StationList />
        <Timeline />
      </main>
      <Footer />
    </>
  )
}

/** The accessible view follows the same story, scene by scene (same store, same progress). */
function Page2D() {
  const scene = useActiveScene()
  switch (scene) {
    case 'entrance':
      return <EntranceUI />
    case 'stairs':
      return <StairsUI />
    case 'lobby':
      return <LobbyUI />
    case 'archive':
      return <ArchiveUI />
    case 'outro':
      return <OutroUI />
    default:
      return <HallPage2D />
  }
}

function Museum() {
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

  useDeepLink()
  useFragmentWatcher()
  useJourneyTracker()
  useTimeSpent()

  // Time is running out: memories fade every 30 seconds
  useEffect(() => {
    const id = window.setInterval(decay, DECAY_INTERVAL_MS)
    return () => window.clearInterval(id)
  }, [decay])

  return (
    <MotionConfig reducedMotion={off ? 'always' : 'user'}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={view}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: off ? 0 : 0.35 }}
        >
          {view === '3d' ? (
            <View3dBoundary>
              <Suspense fallback={<LoadingScreen />}>
                <MuseumScene />
              </Suspense>
            </View3dBoundary>
          ) : (
            <Page2D />
          )}
        </motion.div>
      </AnimatePresence>
      <TourBar />
      <DonateModal />
      <Onboarding />
      <SettingsPanel />
      <PanelHost />
      <EchoHost />
      <PortalFlash />
      <FragmentFlash />
      <SceneFade />
      <GlNotice />
      <LiveRegion />
    </MotionConfig>
  )
}

/** Tiny router: the museum lives at "/", every other path is a lost year. */
function App() {
  const [path, setPath] = useState(() => window.location.pathname)
  useEffect(() => {
    const onPop = () => setPath(window.location.pathname)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  if (path === '/echo' || path === '/echo/') return <EchoAbout /> // public documentation page
  return path === '/' || path === '/index.html' ? (
    <ProfileGate>
      <Museum />
    </ProfileGate>
  ) : (
    <NotFound />
  )
}

export default App
