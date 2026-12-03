import { useLayoutEffect, useMemo, useRef } from 'react'
import { Stars, Text } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { cine, easeInOut } from '../cine'
import { FONT_URL } from '../font'
import { softTexture } from '../textures'
import { Backdrop } from './common'
import { glow, setFov } from './helpers'

const STEPS = 150
const RISE = 0.2
const TURN = 0.21
const RADIUS = 2.9
const WALL_R = 5.6
const LAST = STEPS - 8
const YEARS = Array.from({ length: 21 }, (_, k) => 2026 + k)

const angleAt = (i: number) => i * TURN
const yAt = (i: number) => -i * RISE
const faceCenter = (a: number) => Math.atan2(-Math.cos(a), -Math.sin(a))

function Year({ k }: { k: number }) {
  const ref = useRef<THREE.Mesh & { fillOpacity: number }>(null)
  const s = k / (YEARS.length - 1)
  const i = s * LAST
  const a = angleAt(i)
  useFrame(() => {
    if (!ref.current) return
    const near = Math.abs(cine.stairsT - s)
    ref.current.fillOpacity = near < 0.09 ? 1 : near < 0.2 ? 0.55 : 0.2
  })
  return (
    <Text
      ref={ref}
      font={FONT_URL}
      position={[Math.cos(a) * WALL_R, yAt(i) + 2.3, Math.sin(a) * WALL_R]}
      rotation-y={faceCenter(a)}
      fontSize={0.9}
      color={glow(YEARS[k] === 2026 ? '#ffffff' : '#9be7ff', 2.2)}
      anchorY="middle"
    >
      {String(YEARS[k])}
    </Text>
  )
}

/** A spiral staircase going down: the camera descends it while the years count up. */
export function StairsScene({ motionOff }: { motionOff: boolean }) {
  const { camera } = useThree()
  const treads = useRef<THREE.InstancedMesh>(null)
  const edges = useRef<THREE.InstancedMesh>(null)
  const rings = useRef<THREE.InstancedMesh>(null)
  const light = useRef<THREE.PointLight>(null)
  const exit = useRef<THREE.SpriteMaterial>(null)
  const soft = useMemo(() => softTexture(), [])
  const look = useMemo(() => new THREE.Vector3(), [])

  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const e = new THREE.Euler()
    const c = new THREE.Color()
    const sc = new THREE.Vector3(1, 1, 1)
    for (let i = 0; i < STEPS; i++) {
      const a = angleAt(i)
      m.compose(new THREE.Vector3(Math.cos(a) * RADIUS, yAt(i), Math.sin(a) * RADIUS), q.setFromEuler(e.set(0, -a, 0)), sc)
      treads.current?.setMatrixAt(i, m)
      m.compose(new THREE.Vector3(Math.cos(a) * RADIUS, yAt(i) + 0.1, Math.sin(a) * RADIUS), q, sc)
      edges.current?.setMatrixAt(i, m)
      edges.current?.setColorAt(i, c.set('#7dd3fc').lerp(new THREE.Color('#c4b5fd'), i / STEPS).multiplyScalar(2))
    }
    for (let j = 0; j < 26; j++) {
      m.compose(new THREE.Vector3(0, yAt(j * 6) + 0.4, 0), q.setFromEuler(e.set(Math.PI / 2, 0, 0)), sc)
      rings.current?.setMatrixAt(j, m)
    }
    for (const mesh of [treads.current, edges.current, rings.current]) {
      if (!mesh) continue
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }, [])

  useFrame(({ clock }) => {
    const t = motionOff ? 0 : clock.elapsedTime
    const s = easeInOut(Math.min(1, cine.stairsT))
    const i = s * LAST
    const a = angleAt(i)
    camera.position.set(Math.cos(a) * RADIUS * 0.92, yAt(i) + 1.75, Math.sin(a) * RADIUS * 0.92)
    const j = Math.min(STEPS, i + 7)
    look.set(Math.cos(angleAt(j)) * RADIUS, yAt(j) + 1.3, Math.sin(angleAt(j)) * RADIUS)
    camera.lookAt(look)
    setFov(camera, 62 + 6 * Math.sin(Math.PI * s))
    if (light.current) {
      light.current.position.set(camera.position.x * 0.6, camera.position.y + 1.6, camera.position.z * 0.6)
      const dip = Math.sin(t * 31) * Math.sin(t * 17) > 0.8 ? 0.25 : 1 // lights flicker
      light.current.intensity = 110 * dip
    }
    if (exit.current) exit.current.opacity = Math.min(1, Math.max(0, (cine.stairsT - 0.8) * 5))
  })

  const endA = angleAt(STEPS) + 0.25
  return (
    <>
      <Backdrop bg="#03040b" fog="#05061a" near={4} far={26} />
      <ambientLight intensity={0.9} color="#7f88d8" />
      <pointLight ref={light} color="#a9c8ff" distance={22} decay={2} />
      <Stars radius={80} depth={30} count={600} factor={3} saturation={0} fade speed={0} />

      <instancedMesh ref={treads} args={[undefined, undefined, STEPS]}>
        <boxGeometry args={[2.6, 0.16, 1.15]} />
        <meshLambertMaterial color="#27306a" />
      </instancedMesh>
      <instancedMesh ref={edges} args={[undefined, undefined, STEPS]}>
        <boxGeometry args={[2.6, 0.03, 0.05]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      {/* central column with glowing rings */}
      <mesh position={[0, -14, 0]}>
        <cylinderGeometry args={[1.1, 1.1, 38, 24]} />
        <meshLambertMaterial color="#141a42" />
      </mesh>
      <instancedMesh ref={rings} args={[undefined, undefined, 26]}>
        <torusGeometry args={[1.14, 0.03, 6, 40]} />
        <meshBasicMaterial color={glow('#c4b5fd', 2.2)} toneMapped={false} />
      </instancedMesh>
      {/* outer wall */}
      <mesh position={[0, -14, 0]}>
        <cylinderGeometry args={[WALL_R + 0.3, WALL_R + 0.3, 42, 40, 1, true]} />
        <meshLambertMaterial color="#121842" side={THREE.BackSide} />
      </mesh>

      {YEARS.map((_, k) => (
        <Year key={k} k={k} />
      ))}

      {/* the doorway at the bottom, glowing */}
      <sprite
        position={[Math.cos(endA) * (WALL_R - 0.3), yAt(STEPS) + 2, Math.sin(endA) * (WALL_R - 0.3)]}
        scale={[9, 9, 1]}
      >
        <spriteMaterial
          ref={exit}
          map={soft}
          color="#cfe9ff"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
    </>
  )
}
