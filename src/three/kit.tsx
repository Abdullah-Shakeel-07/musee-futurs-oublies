/*
 * The diorama kit: one palette, a handful of cached matte materials and beveled geometries,
 * fake (baked-looking) blob shadows, blinking lights and slow machinery.
 * Every new scene is assembled from these so the look stays consistent and cheap:
 * no bloom, no real-time shadows, few lights.
 */
import { useMemo, useRef, type ReactNode } from 'react'
import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { PAL, bevel, matte, metal } from './palette'

let shadowTex: THREE.CanvasTexture | null = null
function shadowTexture() {
  if (shadowTex) return shadowTex
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(0,0,0,0.75)')
  grad.addColorStop(0.55, 'rgba(0,0,0,0.35)')
  grad.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  shadowTex = new THREE.CanvasTexture(c)
  return shadowTex
}

/* ------------------------------------------------------------ components */

type V3 = [number, number, number]

/** A beveled block in a matte colour. */
export function Block({
  size,
  color,
  r = 0.06,
  position,
  rotation,
  metallic = false,
}: {
  size: V3
  color: string
  r?: number
  position?: V3
  rotation?: V3
  metallic?: boolean
}) {
  return (
    <mesh geometry={bevel(size[0], size[1], size[2], r)} material={metallic ? metal(color) : matte(color)} position={position} rotation={rotation} />
  )
}

/** Soft dark blob on the floor: a baked-looking contact shadow, free to render. */
export function BlobShadow({ position, size = [2, 2], opacity = 0.6 }: { position: V3; size?: [number, number]; opacity?: number }) {
  const tex = shadowTexture()
  return (
    <mesh rotation-x={-Math.PI / 2} position={[position[0], position[1] + 0.012, position[2]]} renderOrder={1}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={tex} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  )
}

/** A light that blinks (status LEDs, lamps that are not quite well). */
export function Blink({
  position,
  color,
  size = 0.08,
  period = 1.6,
  phase = 0,
  duty = 0.5,
  motionOff = false,
}: {
  position: V3
  color: string
  size?: number
  period?: number
  phase?: number
  duty?: number
  motionOff?: boolean
}) {
  const ref = useRef<THREE.Mesh>(null)
  const dim = useMemo(() => new THREE.Color(color).multiplyScalar(0.18), [color])
  const on = useMemo(() => new THREE.Color(color), [color])
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color }), [color])
  useFrame(({ clock }) => {
    if (motionOff) return
    const k = ((clock.elapsedTime / period + phase) % 1) < duty
    mat.color.copy(k ? on : dim)
  })
  return (
    <mesh ref={ref} position={position} material={mat}>
      <boxGeometry args={[size, size, size * 0.6]} />
    </mesh>
  )
}

/** Slowly turning machinery (fans, dishes, wheels). */
export function Rotor({
  children,
  speed = 0.4,
  axis = 'y',
  position,
  motionOff = false,
}: {
  children: ReactNode
  speed?: number
  axis?: 'x' | 'y' | 'z'
  position?: V3
  motionOff?: boolean
}) {
  const ref = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    if (!motionOff && ref.current) ref.current.rotation[axis] += Math.min(dt, 0.05) * speed
  })
  return (
    <group ref={ref} position={position}>
      {children}
    </group>
  )
}

/** The usual diorama light rig: soft sky/ground fill + one gentle key light, plus fog. */
export function DioramaLights({ fogNear = 18, fogFar = 60, keyLight = 1.2 }: { fogNear?: number; fogFar?: number; keyLight?: number }) {
  return (
    <>
      <color attach="background" args={[PAL.night]} />
      <fog attach="fog" args={[PAL.fog, fogNear, fogFar]} />
      <hemisphereLight args={['#c9b8ff', '#211936', 1.4]} />
      <directionalLight position={[10, 14, 12]} intensity={keyLight} color="#efe6ff" />
      <directionalLight position={[-10, 6, 4]} intensity={keyLight * 0.35} color="#35D8D0" />
    </>
  )
}

/**
 * A label pinned to an object in the world (like the name tags in a map game).
 * Pointer-only: keyboard and screen readers get a real button in the HTML overlay instead.
 */
export function Tag({
  position,
  children,
  onClick,
  tone = 'plain',
}: {
  position: V3
  children: ReactNode
  onClick?: () => void
  tone?: 'plain' | 'action'
}) {
  const action = tone === 'action'
  return (
    <Html position={position} center zIndexRange={[20, 0]} style={{ pointerEvents: onClick ? 'auto' : 'none' }}>
      <div
        onClick={onClick}
        className={`select-none whitespace-nowrap rounded-md border-2 px-2.5 py-1 font-mono text-[11px] font-bold tracking-widest uppercase shadow-[3px_3px_0_rgba(0,0,0,0.45)] ${
          action
            ? 'cursor-pointer border-[#0f3d3a] bg-[#35D8D0] text-[#211936] hover:bg-[#8ff0ea]'
            : 'border-[#33244f] bg-[#e4dcff] text-[#211936]'
        }`}
      >
        {children}
      </div>
    </Html>
  )
}

