import { Component, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { inField } from '../lib/keys'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import { LoadingScreen } from '../components/LoadingScreen'
import { EXHIBITS } from '../data/exhibits'
import { useMotionOff } from '../hooks/useMotionOff'
import { useActiveScene } from '../hooks/useActiveScene'
import { EntranceUI } from '../components/scenes/EntranceUI'
import { LobbyUI } from '../components/scenes/LobbyUI'
import { ArchiveUI } from '../components/scenes/ArchiveUI'
import { OutroUI } from '../components/scenes/OutroUI'
import { StairsUI } from '../components/scenes/StairsUI'
import { useT } from '../i18n'
import { useMuseumStore } from '../store/useMuseumStore'
import { isModalOpen, useUiStore } from '../store/useUiStore'
import { AccessibleList } from './AccessibleList'
import { ExhibitOverlay } from './ExhibitOverlay'
import { Hud } from './Hud'
import { layoutExhibits, type Placed } from './layout'
import { HallAccess } from './HallAccess'
import { clearFocus, nav, railBy } from './nav'
import { EntranceScene } from './scenes/EntranceScene'
import { EchoLight } from './EchoLight'
import { HallScene } from './scenes/HallScene'
import { LobbyScene } from './scenes/LobbyScene'
import { ArchiveScene } from './scenes/ArchiveScene'
import { OutroScene } from './scenes/OutroScene'
import { StairsScene } from './scenes/StairsScene'

/** If anything in the 3D scene crashes, fall back to the 2D view instead of a blank page. */
class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onError()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

/** Rendered inside the Suspense boundary: mounts only once fonts etc. are ready. */
function Ready({ onReady }: { onReady: () => void }) {
  useEffect(onReady, [onReady])
  return null
}

export default function MuseumScene() {
  const t = useT()
  const lang = useMuseumStore((s) => s.language)
  const donated = useMuseumStore((s) => s.donated)
  const motionOff = useMotionOff()
  const setView = useUiStore((s) => s.setView)
  const announce = useUiStore((s) => s.announce)
  const introDone = useUiStore((s) => s.introDone)
  const scene = useActiveScene()
  const readable = useMuseumStore((s) => s.readableMode)
  const currentYear = useUiStore((s) => s.currentYear)
  const focusedId = useUiStore((s) => s.focusedId)

  const placed: Placed[] = useMemo(() => layoutExhibits([...EXHIBITS, ...donated]), [donated])
  const [ready, setReady] = useState(false)
  const [visible, setVisible] = useState(() => !document.hidden)
  const wrap = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    return () => {
      document.body.style.cursor = ''
    }
  }, [])

  // Pause rendering while the tab is hidden
  useEffect(() => {
    const onVis = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  // Scroll wheel / trackpad / touch drag / keys move the camera along the rail
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const locked = () => {
      const u = useUiStore.getState()
      return scene !== 'hall' || !nav.introDone || u.openId !== null || u.tourActive || isModalOpen(u)
    }

    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      if (locked()) return
      railBy(-(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY) * 0.012)
    }
    let dragging = false
    let lastY = 0
    let startY = 0
    let samples: { y: number; t: number }[] = []
    const onDown = (e: PointerEvent) => {
      dragging = true
      lastY = startY = e.clientY
      nav.dragged = false
      nav.velocity = 0
      samples = [{ y: e.clientY, t: performance.now() }]
    }
    const onMove = (e: PointerEvent) => {
      if (!dragging) return
      if (Math.abs(e.clientY - startY) > 6) nav.dragged = true
      const dy = e.clientY - lastY
      lastY = e.clientY
      if (nav.dragged && !locked()) railBy(dy * 0.05) // swipe up = go forward
      const now = performance.now()
      samples.push({ y: e.clientY, t: now })
      samples = samples.filter((p) => now - p.t < 120)
    }
    const onUp = () => {
      // keep gliding after a swipe (not with reduced motion)
      if (dragging && nav.dragged && !locked() && samples.length > 1 && !useMuseumStore.getState().reducedMotion) {
        const a = samples[0]
        const b = samples[samples.length - 1]
        const dt = (b.t - a.t) / 1000
        if (dt > 0 && performance.now() - b.t < 80) nav.velocity = Math.max(-30, Math.min(30, ((b.y - a.y) / dt) * 0.05))
      }
      dragging = false
      window.setTimeout(() => (nav.dragged = false), 60)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)

    const setKey = (down: boolean) => (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      // a key released while a panel is open must still be released (else the camera keeps walking)
      if (!down && (k === 'arrowup' || k === 'w')) nav.keys.fwd = false
      if (!down && (k === 'arrowdown' || k === 's')) nav.keys.back = false
      if (!down) return
      if (e.ctrlKey || e.metaKey || e.altKey || inField(e)) return
      if (locked()) return
      if (k === 'arrowup' || k === 'w') nav.keys.fwd = down
      else if (k === 'arrowdown' || k === 's') nav.keys.back = down
      else return
      if (down) clearFocus()
      e.preventDefault()
    }
    const kd = setKey(true)
    const ku = setKey(false)
    const reset = () => (nav.keys.fwd = nav.keys.back = false)
    window.addEventListener('keydown', kd)
    window.addEventListener('keyup', ku)
    window.addEventListener('blur', reset)
    return () => {
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      window.removeEventListener('keydown', kd)
      window.removeEventListener('keyup', ku)
      window.removeEventListener('blur', reset)
    }
  }, [scene])

  // Welcome message once the visitor is inside
  useEffect(() => {
    if (ready && introDone && scene === 'hall') announce(t.welcome3d, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, introDone])

  // Announce the year and the exhibit in front of the camera once movement settles
  useEffect(() => {
    if (!ready || !introDone || scene !== 'hall' || focusedId) return // a focused button already speaks for itself
    const id = window.setTimeout(() => {
      const near = placed.find((p) => Math.abs(p.z - nav.z) < 2.6)
      announce(
        near ? `${t.yearIs(currentYear)} — ${near.exhibit.title[lang]}` : t.yearIs(currentYear),
        true,
      )
    }, 1100)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentYear, focusedId])

  return (
    <div className="fixed inset-0 overflow-hidden bg-night">
      <div ref={wrap} aria-hidden="true" className="absolute inset-0 touch-none">
        <SceneBoundary onError={() => setView('2d')}>
          <Canvas
            frameloop={visible ? 'always' : 'never'}
            dpr={[1, 1.5]}
            gl={{ antialias: false, powerPreference: 'high-performance' }}
            camera={{ position: [0, 2.5, 17], fov: 56, near: 0.1, far: 500 }}
            onCreated={({ gl }) =>
              // R3F also "loses" the context when the canvas is unmounted on purpose (e.g. a trip to /echo): only a still-attached canvas means a real loss
              gl.domElement.addEventListener('webglcontextlost', () => gl.domElement.isConnected && setView('2d'))
            }
          >
            {/* Waits for the font and builds the whole scene before showing it */}
            <SuspenseInCanvas>
              {scene === 'entrance' && <EntranceScene motionOff={motionOff} />}
              {scene === 'stairs' && <StairsScene motionOff={motionOff} />}
              {scene === 'lobby' && <LobbyScene motionOff={motionOff} />}
              {scene === 'hall' && <HallScene placed={placed} motionOff={motionOff} />}
              {scene === 'archive' && <ArchiveScene motionOff={motionOff} />}
              {(scene === 'lobby' || scene === 'hall') && <EchoLight motionOff={motionOff} />}
              {scene === 'outro' && <OutroScene motionOff={motionOff} />}
              <Ready onReady={() => setReady(true)} />
              {/* One bloom setup for the whole story */}
              <EffectComposer multisampling={0}>
                <Bloom
                  mipmapBlur
                  intensity={readable ? 0.35 : 0.95}
                  luminanceThreshold={0.75}
                  luminanceSmoothing={0.2}
                />
                <Vignette eskil={false} offset={0.25} darkness={0.75} />
              </EffectComposer>
            </SuspenseInCanvas>
          </Canvas>
        </SceneBoundary>
      </div>

      {scene === 'entrance' && <EntranceUI />}
      {scene === 'stairs' && <StairsUI />}
      {scene === 'lobby' && <LobbyUI />}
      {scene === 'archive' && <ArchiveUI />}
      {scene === 'outro' && <OutroUI />}
      {scene === 'hall' && (
        <>
          <Hud placed={placed} />
          <HallAccess />
          <AccessibleList placed={placed} />
          <ExhibitOverlay />
        </>
      )}
      {!ready && <LoadingScreen />}
    </div>
  )
}

import { Suspense } from 'react'
function SuspenseInCanvas({ children }: { children: ReactNode }) {
  return <Suspense fallback={null}>{children}</Suspense>
}
