import { useMemo, useRef } from 'react'
import { Stars } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import { useT } from '../i18n'
import { useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'
import { Corridor } from './Corridor'
import { ExhibitFrame } from './ExhibitFrame'
import {
  CORRIDOR_END,
  NOW_YEAR,
  START_YEAR,
  END_YEAR,
  yearToZ,
  zToYear,
  type Placed,
} from './layout'
import { clampZ, nav } from './nav'
import { Bursts, Dust } from './Particles'
import { Portal } from './Portal'

export const INTRO_SECONDS = 3
const INTRO_START_Z = 58
const UP = new THREE.Vector3(0, 1, 0)
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/** Camera on a rail: intro fly-through, smooth scrolling, fly-to-frame. */
function CameraRig({ motionOff }: { motionOff: boolean }) {
  const { camera, pointer } = useThree()
  const m = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const target = useMemo(() => new THREE.Vector3(), [])
  const wantPos = useMemo(() => new THREE.Vector3(), [])
  const dir = useMemo(() => new THREE.Vector3(), [])
  const right = useMemo(() => new THREE.Vector3(), [])
  const lastYear = useRef(0)

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const cam = camera as THREE.PerspectiveCamera

    if (!nav.introDone) {
      nav.introT = Math.min(1, nav.introT + dt / INTRO_SECONDS)
      const e = easeInOut(nav.introT)
      cam.position.set(0, 1.6, THREE.MathUtils.lerp(INTRO_START_Z, nav.z, e))
      cam.lookAt(0, 1.6, cam.position.z - 20)
      cam.fov = 60 + 38 * Math.sin(Math.PI * e) // warp effect while crossing the portal
      cam.updateProjectionMatrix()
      if (nav.introT >= 1) {
        nav.introDone = true
        cam.fov = 60
        cam.updateProjectionMatrix()
        useUiStore.setState({ introDone: true })
      }
      return
    }

    if (!nav.focusId) {
      const k = (nav.keys.fwd ? 1 : 0) - (nav.keys.back ? 1 : 0)
      if (k) nav.targetZ = clampZ(nav.targetZ - k * 11 * dt)
      if (Math.abs(nav.velocity) > 0.05) {
        nav.targetZ = clampZ(nav.targetZ + nav.velocity * dt)
        nav.velocity *= Math.exp(-dt * 3.5)
      } else nav.velocity = 0
    } else {
      nav.velocity = 0
    }
    const k = motionOff ? 1 : 1 - Math.exp(-dt * 3.2)
    nav.z += (nav.targetZ - nav.z) * k

    const focus = nav.focusId ? nav.placed.get(nav.focusId) : undefined
    if (focus) {
      wantPos.set(focus.x * 0.08, 1.65, focus.z + 0.6)
      target.set(focus.x, 2.0, focus.z)
      if (useUiStore.getState().openId) {
        // keep the frame visible next to the exhibit panel
        dir.subVectors(target, wantPos)
        right.crossVectors(dir, UP).normalize()
        if (window.innerWidth >= 768) target.addScaledVector(right, 1.25)
        else target.y -= 1.0
      }
    } else {
      wantPos.set(0, 1.6, nav.z)
      const sway = motionOff ? 0 : 1
      target.set(pointer.x * 1.6 * sway, 1.55 + pointer.y * 0.5 * sway, nav.z - 8)
    }
    camera.position.lerp(wantPos, k)
    nav.settled = camera.position.distanceTo(wantPos) < 0.15 && Math.abs(nav.targetZ - nav.z) < 0.2
    m.lookAt(camera.position, target, UP)
    q.setFromRotationMatrix(m)
    camera.quaternion.slerp(q, k)

    const year = THREE.MathUtils.clamp(
      Math.round(zToYear(focus ? focus.z : nav.z)),
      START_YEAR,
      END_YEAR,
    )
    if (year !== lastYear.current) {
      lastYear.current = year
      useUiStore.setState({ currentYear: year })
    }
  })
  return null
}

const FOG_PAST = new THREE.Color('#070a1c')
const FOG_FUTURE = new THREE.Color('#1b1048')
const LIGHT_PAST = new THREE.Color('#ffd9a0')
const LIGHT_FUTURE = new THREE.Color('#9fdcff')

/** Beyond 2026 the fog thickens and colours shift to cyan/purple. */
function Atmosphere() {
  const fog = useRef<THREE.Fog>(null)
  const bg = useRef<THREE.Color>(null)
  const light = useRef<THREE.PointLight>(null)
  const readable = useMuseumStore((s) => s.readableMode)

  useFrame(({ camera }) => {
    const year = zToYear(camera.position.z)
    const t = THREE.MathUtils.smoothstep(year, NOW_YEAR - 3, NOW_YEAR + 1)
    if (fog.current) {
      fog.current.color.lerpColors(FOG_PAST, FOG_FUTURE, t)
      fog.current.near = THREE.MathUtils.lerp(10, 3, t * (readable ? 0.3 : 1))
      fog.current.far = THREE.MathUtils.lerp(85, 42, t * (readable ? 0.3 : 1))
    }
    bg.current?.lerpColors(FOG_PAST, FOG_FUTURE, t).multiplyScalar(0.5)
    if (light.current) {
      light.current.position.set(0, 3.4, camera.position.z - 3)
      light.current.color.lerpColors(LIGHT_PAST, LIGHT_FUTURE, t)
    }
  })

  return (
    <>
      <color ref={bg} attach="background" args={['#04050d']} />
      <fog ref={fog} attach="fog" args={['#070a1c', 10, 85]} />
      <ambientLight intensity={0.55} color="#8a93d6" />
      <pointLight ref={light} intensity={90} distance={26} decay={2} />
    </>
  )
}

export function Scene({ placed, motionOff }: { placed: Placed[]; motionOff: boolean }) {
  const t = useT()
  const readable = useMuseumStore((s) => s.readableMode)
  const nowZ = yearToZ(NOW_YEAR)

  return (
    <>
      <Atmosphere />
      <Stars radius={220} depth={60} count={2500} factor={5} saturation={0} fade speed={motionOff ? 0 : 0.6} />
      <Corridor />

      {/* time portal you travel through at the very start */}
      <Portal
        entrance
        position={[0, 3.1, 11]}
        radius={3.1}
        colorA="#7dd3fc"
        colorB="#c4b5fd"
        alpha={0.5}
        motionOff={motionOff}
      />
      {/* 2026: "You are here" */}
      <Portal
        position={[0, 3.1, nowZ]}
        radius={3.1}
        colorA="#ffffff"
        colorB="#b69cff"
        alpha={0.22}
        motionOff={motionOff}
        title={t.nowTitle}
        subtitle={t.nowSub}
      />

      {placed.map((p) => (
        <ExhibitFrame key={p.exhibit.id} placed={p} />
      ))}

      <Dust count={140} zFrom={8} zTo={nowZ} color="#ffd28a" motionOff={motionOff} />
      <Dust count={320} zFrom={nowZ} zTo={CORRIDOR_END} color="#8fd8ff" size={0.11} motionOff={motionOff} />
      <Bursts motionOff={motionOff} />
      <CameraRig motionOff={motionOff} />

      <EffectComposer multisampling={0}>
        <Bloom
          mipmapBlur
          intensity={readable ? 0.35 : 0.95}
          luminanceThreshold={0.75}
          luminanceSmoothing={0.2}
        />
        <Vignette eskil={false} offset={0.25} darkness={0.75} />
      </EffectComposer>
    </>
  )
}
