import { Component, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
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
import { inHall } from '../data/hall'
import { useT } from '../i18n'
import { useMuseumStore } from '../store/useMuseumStore'
import { isModalOpen, useUiStore } from '../store/useUiStore'
import { AccessibleList } from './AccessibleList'
import { ExhibitOverlay } from './ExhibitOverlay'
import { Hud } from './Hud'
import { layoutExhibits, type Placed } from './layout'
import { HallAccess } from './HallAccess'
import { cine } from './cine'
import { clearFocus, nav } from './nav'
import { lookBy, walk, walkBy } from './scenes/promenade'
import { ArrivalWorld } from './scenes/ArrivalWorld'
import { OutroScene } from './scenes/OutroScene'

/** Pixel ratio: as before at most 1.5 (and at least 1); a struggling device may go down to 0.75. */
const MAX_DPR = Math.min(1.5, Math.max(1, typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1))
const MIN_DPR = 0.75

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

const inField = (e: KeyboardEvent) =>
  e.target instanceof HTMLElement &&
  (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))

export default function MuseumScene() {
  const t = useT()
  const donated = useMuseumStore((s) => s.donated)
  const motionOff = useMotionOff()
  const setView = useUiStore((s) => s.setView)
  const announce = useUiStore((s) => s.announce)
  const introDone = useUiStore((s) => s.introDone)
  const scene = useActiveScene()
  const readable = useMuseumStore((s) => s.readableMode)

  // the hall shows six exhibits only (see data/hall.ts)
  const placed: Placed[] = useMemo(() => layoutExhibits([...EXHIBITS, ...donated]).filter((p) => inHall(p.exhibit.id)), [donated])
  // keyboard focus on an exhibit button tells the camera where to look
  useLayoutEffect(() => {
    nav.placed = new Map(placed.map((p) => [p.exhibit.id, p]))
  }, [placed])
  const [dpr, setDpr] = useState(MAX_DPR)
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

  // In the hall: scroll / swipe / up-down keys walk the promenade; a sideways drag (or A / D) looks around
  useEffect(() => {
    const el = wrap.current
    if (!el || scene !== 'hall') return
    const locked = () => {
      const u = useUiStore.getState()
      return !!u.openId || isModalOpen(u) || cine.archiveOpening
    }
    const walkOn = (ds: number) => {
      clearFocus()
      walkBy(ds)
    }

    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      if (locked()) return
      walkOn((e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY) * 0.008)
    }
    let dragging = false
    let axis: 'x' | 'y' | null = null
    let lastX = 0
    let lastY = 0
    let startX = 0
    let startY = 0
    const onDown = (e: PointerEvent) => {
      dragging = true
      axis = null
      lastX = startX = e.clientX
      lastY = startY = e.clientY
      nav.dragged = false
    }
    const onMove = (e: PointerEvent) => {
      if (!dragging) return
      const dx = e.clientX - lastX
      const dy = e.clientY - lastY
      lastX = e.clientX
      lastY = e.clientY
      if (!axis) {
        const ax = Math.abs(e.clientX - startX)
        const ay = Math.abs(e.clientY - startY)
        if (Math.max(ax, ay) < 6) return
        axis = ax > ay ? 'x' : 'y'
        nav.dragged = true
      }
      if (locked()) return
      if (axis === 'x') lookBy(dx * 0.005)
      else walkOn(-dy * 0.03) // swipe up = walk on
    }
    const onUp = () => {
      dragging = false
      window.setTimeout(() => (nav.dragged = false), 60)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)

    const setKey = (down: boolean) => (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || inField(e)) return
      if (down && locked()) return
      const k = e.key.toLowerCase()
      if (k === 'arrowup' || k === 'w') walk.keys.fwd = down
      else if (k === 'arrowdown' || k === 's') walk.keys.back = down
      else if (k === 'a') walk.keys.left = down
      else if (k === 'd') walk.keys.right = down
      else return
      if (down) clearFocus()
      e.preventDefault()
    }
    const kd = setKey(true)
    const ku = setKey(false)
    const reset = () => (walk.keys.fwd = walk.keys.back = walk.keys.left = walk.keys.right = false)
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
      reset()
    }
  }, [scene])

  // Welcome message once the visitor is inside
  useEffect(() => {
    if (ready && introDone && scene === 'hall') announce(t.welcome3d, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, introDone])

  return (
    <div className="fixed inset-0 overflow-hidden bg-night">
      <div ref={wrap} aria-hidden="true" className="absolute inset-0 touch-none">
        <SceneBoundary onError={() => setView('2d')}>
          <Canvas
            frameloop={visible ? 'always' : 'never'}
            dpr={dpr}
            gl={{ antialias: false, powerPreference: 'high-performance' }}
            camera={{ position: [0, 2.5, 17], fov: 56, near: 0.1, far: 500 }}
            onCreated={({ gl }) =>
              gl.domElement.addEventListener('webglcontextlost', () => setView('2d'))
            }
          >
            {/* Adaptive resolution: only a device that cannot keep up renders fewer pixels (never more than before) */}
            <PerformanceMonitor
              onDecline={() => setDpr((d) => Math.max(MIN_DPR, d - 0.25))}
              onIncline={() => setDpr((d) => Math.min(MAX_DPR, d + 0.25))}
              flipflops={4}
              onFallback={() => setDpr(Math.max(MIN_DPR, MAX_DPR - 0.5))}
            />
            {/* Waits for the font and builds the whole scene before showing it */}
            <SuspenseInCanvas>
              {/* entrance, stairs and lobby are one connected place, mounted once */}
              {(scene === 'entrance' || scene === 'stairs' || scene === 'lobby' || scene === 'hall') && <ArrivalWorld scene={scene} motionOff={motionOff} />}
              {(scene === 'outro' || scene === 'archive') && <OutroScene motionOff={motionOff} />}
              <Ready onReady={() => setReady(true)} />
              {/* Bloom only for the scenes that have not moved to the diorama look yet */}
              {(scene === 'archive' || scene === 'outro') && (
              <EffectComposer multisampling={0}>
                <Bloom
                  mipmapBlur
                  intensity={readable ? 0.35 : 0.95}
                  luminanceThreshold={0.75}
                  luminanceSmoothing={0.2}
                />
                <Vignette eskil={false} offset={0.25} darkness={0.75} />
              </EffectComposer>
              )}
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
          <Hud />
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
