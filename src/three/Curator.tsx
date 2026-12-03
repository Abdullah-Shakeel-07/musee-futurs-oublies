import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { softTexture } from './textures'

const CORE = new THREE.Color('#9be7ff')
const RING = new THREE.Color('#c4b5fd')

/**
 * The Curator: a stylised hologram — a glowing orb with orbiting rings.
 * (Placeholder: later it will talk through the "Copilote Responsable" chat.)
 */
export function Curator({
  position = [0, 0, 0],
  scale = 1,
  hovered = false,
  motionOff,
}: {
  position?: [number, number, number]
  scale?: number
  hovered?: boolean
  motionOff: boolean
}) {
  const group = useRef<THREE.Group>(null)
  const core = useRef<THREE.MeshBasicMaterial>(null)
  const r1 = useRef<THREE.Mesh>(null)
  const r2 = useRef<THREE.Mesh>(null)
  const halo = useRef<THREE.SpriteMaterial>(null)
  const light = useRef<THREE.PointLight>(null)
  const g = useRef(0)
  const soft = useMemo(() => softTexture(), [])
  const coreCol = useMemo(() => new THREE.Color(), [])

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const t = motionOff ? 0 : clock.elapsedTime
    g.current += ((hovered ? 1 : 0) - g.current) * Math.min(1, dt * 8)
    if (group.current) group.current.position.y = position[1] + Math.sin(t * 1.1) * 0.12
    if (r1.current) r1.current.rotation.set(t * 0.8, t * 0.5, 0)
    if (r2.current) r2.current.rotation.set(1.1, t * -0.7, t * 0.3)
    const pulse = 1 + Math.sin(t * 2.2) * 0.12
    if (core.current) core.current.color.copy(coreCol.copy(CORE).multiplyScalar((1.6 + g.current * 1.2) * pulse))
    if (halo.current) halo.current.opacity = 0.35 + g.current * 0.35
    if (light.current) light.current.intensity = 14 + g.current * 30
  })

  return (
    <group ref={group} position={position} scale={scale}>
      <mesh>
        <icosahedronGeometry args={[0.55, 1]} />
        <meshBasicMaterial ref={core} toneMapped={false} wireframe={false} />
      </mesh>
      <mesh scale={1.35}>
        <icosahedronGeometry args={[0.55, 1]} />
        <meshBasicMaterial color={CORE} toneMapped={false} wireframe transparent opacity={0.35} />
      </mesh>
      <mesh ref={r1}>
        <torusGeometry args={[0.95, 0.025, 6, 64]} />
        <meshBasicMaterial color={RING.clone().multiplyScalar(2.4)} toneMapped={false} />
      </mesh>
      <mesh ref={r2}>
        <torusGeometry args={[1.15, 0.02, 6, 64]} />
        <meshBasicMaterial color={CORE.clone().multiplyScalar(2)} toneMapped={false} />
      </mesh>
      <sprite scale={[3.2, 3.2, 1]}>
        <spriteMaterial ref={halo} map={soft} color="#8fd8ff" transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <pointLight ref={light} color="#9be7ff" distance={9} decay={2} />
    </group>
  )
}
