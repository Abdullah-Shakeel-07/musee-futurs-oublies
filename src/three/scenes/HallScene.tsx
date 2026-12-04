import { useEffect, useLayoutEffect, useState } from 'react'
import { useCursor } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { EXIT_Z } from '../../data/stations'
import { initialDeepLink } from '../../lib/deeplink'
import { leaveMuseum } from '../../lib/scenes'
import { useExitOpen } from '../../lib/progress'
import { useT } from '../../i18n'
import { useUiStore } from '../../store/useUiStore'
import { Avatar, FOLLOW } from '../Avatar'
import { Dust } from '../Particles'
import { type Placed } from '../layout'
import { flyToExhibit, nav, resetNav } from '../nav'
import { Portal } from '../Portal'
import { Scene } from '../Scene'
import { Stations } from '../Stations'
import { glow } from './helpers'

// a shared link is used once: later visits to the hall start in the plaza as usual
let deepLinkPending = initialDeepLink

const WALL = '#0d1024'

/** The plaza in front of the gallery: where the stations stand. */
function Plaza() {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 22]}>
        <planeGeometry args={[24, 28]} />
        <meshLambertMaterial color="#0b0e20" />
      </mesh>
      {[10.5, 5].map((r, i) => (
        <mesh key={r} rotation-x={-Math.PI / 2} position={[0, 0.03, 20]}>
          <torusGeometry args={[r, 0.045, 6, 96]} />
          <meshBasicMaterial color={glow(i ? '#c4b5fd' : '#7dd3fc', 1.6)} toneMapped={false} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 12, 3.5, 22]} rotation-y={(-s * Math.PI) / 2}>
            <planeGeometry args={[28, 7]} />
            <meshLambertMaterial color={WALL} />
          </mesh>
          <mesh position={[s * 8.35, 3.5, 8]}>
            <planeGeometry args={[7.3, 7]} />
            <meshLambertMaterial color={WALL} />
          </mesh>
          {[12, 17, 22, 27, 32].map((z) => (
            <mesh key={z} position={[s * 11.9, 3, z]}>
              <boxGeometry args={[0.1, 5, 0.1]} />
              <meshBasicMaterial color={glow(s < 0 ? '#7dd3fc' : '#c4b5fd', 1.8)} toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, 3.5, 36]} rotation-y={Math.PI}>
        <planeGeometry args={[24, 7]} />
        <meshLambertMaterial color={WALL} />
      </mesh>
      <pointLight position={[0, 6, 22]} intensity={70} distance={28} decay={2} color="#b8c4ff" />
    </group>
  )
}

/** The way home at the end of the gallery: it lights up when enough is saved. */
function ExitPortal({ motionOff }: { motionOff: boolean }) {
  const t = useT()
  const open = useExitOpen()
  const [hover, setHover] = useState(false)
  useCursor(hover)
  return (
    <group>
      <Portal
        position={[0, 2.7, EXIT_Z]}
        radius={2.3}
        colorA={open ? '#7dd3fc' : '#3a3f63'}
        colorB={open ? '#c4b5fd' : '#4a5078'}
        alpha={open ? (hover ? 0.85 : 0.6) : 0.1}
        motionOff={motionOff}
        title={open ? t.exitHallLabel : t.exitLabel}
      />
      <mesh
        position={[0, 2.7, EXIT_Z + 0.3]}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHover(true)
        }}
        onPointerOut={() => setHover(false)}
        onClick={(e) => {
          e.stopPropagation()
          if (!nav.dragged) leaveMuseum()
        }}
      >
        <circleGeometry args={[2.6, 24]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      {open && <pointLight position={[0, 2.7, EXIT_Z + 3]} intensity={60} distance={18} decay={2} color="#a99bff" />}
    </group>
  )
}

/** Opens the shared exhibit once the hall is on screen. */
function DeepLinkOpen() {
  useEffect(() => {
    const id = deepLinkPending
    if (!id) return
    deepLinkPending = null
    useUiStore.getState().setFilter('all')
    flyToExhibit(id)
    useUiStore.getState().setOpenId(id)
  }, [])
  return null
}

/** The main hall: plaza with stations + the existing gallery corridor + the exit portal. */
export function HallScene({ placed, motionOff }: { placed: Placed[]; motionOff: boolean }) {
  const { camera } = useThree()

  useLayoutEffect(() => {
    resetNav(true)
    const deep = deepLinkPending ? placed.find((p) => p.exhibit.id === deepLinkPending) : undefined
    if (deep) nav.z = nav.targetZ = deep.z // arriving by link: start in front of that exhibit
    const cam = camera as THREE.PerspectiveCamera
    cam.fov = 60
    cam.updateProjectionMatrix()
    camera.position.set(0, FOLLOW.height, nav.z + FOLLOW.back)
    camera.lookAt(0, 1.5, nav.z - FOLLOW.lookAhead)
    useUiStore.setState({ introDone: true, openId: null, focusedId: null, currentYear: 2006 })
    return () => {
      useUiStore.setState({ introDone: false })
      document.body.style.cursor = ''
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useLayoutEffect(() => {
    nav.placed = new Map(placed.map((p) => [p.exhibit.id, p]))
  }, [placed])

  return (
    <>
      <Scene placed={placed} motionOff={motionOff} />
      <Plaza />
      <Stations motionOff={motionOff} />
      <Avatar motionOff={motionOff} />
      <ExitPortal motionOff={motionOff} />
      <Dust count={90} zFrom={8} zTo={36} width={22} height={7} color="#9fdcff" motionOff={motionOff} />
      <DeepLinkOpen />
    </>
  )
}
