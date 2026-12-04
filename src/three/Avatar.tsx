import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { nav } from './nav'
import { glow } from './scenes/helpers'

/** Where the follow camera sits relative to the avatar (also used by the camera rig). */
export const FOLLOW = { back: 7, height: 3.9, lookAhead: 7 }

const SKIN = '#e3b690'
const JACKET = '#6d5bd0'
const PANTS = '#27325e'
const BOOTS = '#12142a'

function Block({ size, pos, color, basic = false }: { size: [number, number, number]; pos: [number, number, number]; color: string; basic?: boolean }) {
  return (
    <mesh position={pos}>
      <boxGeometry args={size} />
      {basic ? <meshBasicMaterial color={glow(color, 2.2)} toneMapped={false} /> : <meshLambertMaterial color={color} flatShading />}
    </mesh>
  )
}

/**
 * The visitor: a little blocky time traveller (original design) who walks along the gallery
 * while the camera follows from behind. He walks when the rail moves and stands otherwise.
 */
export function Avatar({ motionOff }: { motionOff: boolean }) {
  const root = useRef<THREE.Group>(null)
  const legL = useRef<THREE.Group>(null)
  const legR = useRef<THREE.Group>(null)
  const armL = useRef<THREE.Group>(null)
  const armR = useRef<THREE.Group>(null)
  const head = useRef<THREE.Group>(null)
  const state = useRef({ phase: 0, swing: 0, yaw: 0 })

  useFrame(({ clock }, rawDt) => {
    const g = root.current
    if (!g) return
    const dt = Math.min(rawDt, 0.05)
    // Hidden while the camera looks at an exhibit / station or goes through the portal
    g.visible = !nav.focusId && !nav.stationId && !nav.exiting
    if (!g.visible) return
    const s = state.current
    const dz = nav.targetZ - nav.z
    const walking = Math.abs(dz) > 0.08 || nav.keys.fwd || nav.keys.back
    const dir = nav.keys.back || dz > 0.08 ? 1 : 0 // 1 = walking back toward the plaza
    s.swing += ((walking && !motionOff ? 1 : 0) - s.swing) * Math.min(1, dt * 10)
    s.phase += dt * 9.5 * s.swing
    const targetYaw = dir ? Math.PI : 0
    s.yaw += (targetYaw - s.yaw) * Math.min(1, dt * 8)
    const sw = Math.sin(s.phase) * 0.75 * s.swing
    const t = motionOff ? 0 : clock.elapsedTime
    if (legL.current) legL.current.rotation.x = sw
    if (legR.current) legR.current.rotation.x = -sw
    if (armL.current) armL.current.rotation.x = -sw * 0.9 + Math.sin(t * 1.6) * 0.03
    if (armR.current) armR.current.rotation.x = sw * 0.9 - Math.sin(t * 1.6) * 0.03
    if (head.current) head.current.rotation.y = motionOff ? 0 : Math.sin(t * 0.7) * 0.18 * (1 - s.swing)
    g.position.set(0, Math.abs(Math.sin(s.phase)) * 0.06 * s.swing, nav.z)
    g.rotation.y = s.yaw
  })

  return (
    <group ref={root}>
      {/* soft shadow */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 0]}>
        <circleGeometry args={[0.55, 20]} />
        <meshBasicMaterial color="#000" transparent opacity={0.45} depthWrite={false} />
      </mesh>
      {/* legs (pivot at the hip) */}
      <group ref={legL} position={[-0.14, 0.72, 0]}>
        <Block size={[0.26, 0.5, 0.26]} pos={[0, -0.25, 0]} color={PANTS} />
        <Block size={[0.28, 0.2, 0.3]} pos={[0, -0.6, -0.02]} color={BOOTS} />
      </group>
      <group ref={legR} position={[0.14, 0.72, 0]}>
        <Block size={[0.26, 0.5, 0.26]} pos={[0, -0.25, 0]} color={PANTS} />
        <Block size={[0.28, 0.2, 0.3]} pos={[0, -0.6, -0.02]} color={BOOTS} />
      </group>
      {/* torso + glowing time-pack */}
      <Block size={[0.54, 0.7, 0.3]} pos={[0, 1.07, 0]} color={JACKET} />
      <Block size={[0.4, 0.1, 0.32]} pos={[0, 0.77, 0]} color="#c4b5fd" basic />
      <Block size={[0.34, 0.42, 0.16]} pos={[0, 1.1, 0.23]} color="#1b2147" />
      <Block size={[0.14, 0.14, 0.05]} pos={[0, 1.12, 0.33]} color="#7dd3fc" basic />
      {/* arms (pivot at the shoulder) */}
      <group ref={armL} position={[-0.39, 1.38, 0]}>
        <Block size={[0.22, 0.62, 0.24]} pos={[0, -0.3, 0]} color={JACKET} />
        <Block size={[0.22, 0.14, 0.24]} pos={[0, -0.65, 0]} color={SKIN} />
      </group>
      <group ref={armR} position={[0.39, 1.38, 0]}>
        <Block size={[0.22, 0.62, 0.24]} pos={[0, -0.3, 0]} color={JACKET} />
        <Block size={[0.22, 0.14, 0.24]} pos={[0, -0.65, 0]} color={SKIN} />
      </group>
      {/* head: hair, face and a cyan visor on the front (-z) */}
      <group ref={head} position={[0, 1.42, 0]}>
        <Block size={[0.46, 0.46, 0.46]} pos={[0, 0.25, 0]} color={SKIN} />
        <Block size={[0.5, 0.18, 0.5]} pos={[0, 0.5, 0.02]} color="#2a1b3d" />
        <Block size={[0.5, 0.3, 0.1]} pos={[0, 0.3, 0.2]} color="#2a1b3d" />
        <Block size={[0.38, 0.1, 0.05]} pos={[0, 0.28, -0.24]} color="#7dd3fc" basic />
      </group>
    </group>
  )
}
