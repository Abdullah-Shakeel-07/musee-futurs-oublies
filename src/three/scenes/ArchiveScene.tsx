import { useMemo, useRef } from 'react'
import { Billboard, Stars, Text } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { fragmentColor } from '../../lib/archive'
import { FRAGMENTS } from '../../lib/narrative'
import { useMuseumStore } from '../../store/useMuseumStore'
import { useUiStore } from '../../store/useUiStore'
import { cine, easeInOut } from '../cine'
import { FONT_URL } from '../font'
import { softTexture } from '../textures'
import { Backdrop } from './common'
import { glow, setFov } from './helpers'

const RADIUS = 8
const ORBIT = 4.2

/** One found fragment, floating around the pedestal as a glowing memory card. Click = reread. */
function Card({ id, i, n, motionOff }: { id: string; i: number; n: number; motionOff: boolean }) {
  const lang = useMuseumStore((s) => s.language)
  const title = FRAGMENTS.find((f) => f.id === id)?.title[lang] ?? ''
  const g = useRef<THREE.Group>(null)
  const color = fragmentColor(id)
  useFrame(({ clock }) => {
    if (!g.current) return
    const t = motionOff ? 0 : clock.elapsedTime
    const fly = easeInOut(Math.min(1, cine.archiveT))
    const a = (i / n) * Math.PI * 2 + t * 0.12
    const oy = 1.9 + Math.sin(t * 0.8 + i) * 0.12
    g.current.position.set(Math.cos(a) * ORBIT * (1 - fly), oy + (1.75 - oy) * fly, Math.sin(a) * ORBIT * (1 - fly))
    const glowing = cine.archiveGlow === id
    const pulse = glowing ? 0.16 + (motionOff ? 0 : 0.05 * Math.sin(t * 5)) : 0
    g.current.scale.setScalar(0.8 * (1 + pulse) * (1 - 0.88 * fly))
  })
  return (
    <group ref={g}>
      <Billboard>
        <group
          onClick={(e) => {
            e.stopPropagation()
            useUiStore.getState().setArchiveReread(id)
          }}
          onPointerOver={() => (document.body.style.cursor = 'pointer')}
          onPointerOut={() => (document.body.style.cursor = '')}
        >
          <mesh position={[0, 0, -0.01]}>
            <planeGeometry args={[2.3, 1.35]} />
            <meshBasicMaterial color={glow(color, 1.7)} toneMapped={false} />
          </mesh>
          <mesh>
            <planeGeometry args={[2.18, 1.23]} />
            <meshBasicMaterial color="#070a1f" />
          </mesh>
          <Text font={FONT_URL} position={[0, 0.02, 0.02]} fontSize={0.2} maxWidth={1.9} textAlign="center" color={glow('#ffffff', 1.4)} anchorY="middle">
            {title}
          </Text>
        </group>
      </Billboard>
    </group>
  )
}

/** A small round room, dark and quiet, with a pedestal; the reveal fills it with light. */
export function ArchiveScene({ motionOff }: { motionOff: boolean }) {
  const { camera } = useThree()
  const found = useMuseumStore((s) => s.fragmentsFound)
  const ids = FRAGMENTS.filter((f) => found.includes(f.id)).map((f) => f.id)
  const soft = useMemo(() => softTexture(), [])
  const light = useRef<THREE.PointLight>(null)
  const halo = useRef<THREE.Sprite>(null)
  const haloMat = useRef<THREE.SpriteMaterial>(null)
  const look = useMemo(() => new THREE.Vector3(0, 1.9, 0), [])

  useFrame(({ clock }) => {
    const t = motionOff ? 0 : clock.elapsedTime
    const fly = easeInOut(Math.min(1, cine.archiveT))
    camera.position.set(Math.sin(t * 0.1) * 0.4, 2.3, 9.6 - 2.6 * fly)
    camera.lookAt(look)
    setFov(camera, 58)
    if (light.current) light.current.intensity = 26 + 420 * fly * fly
    if (halo.current) halo.current.scale.setScalar(3.2 + 46 * fly * fly)
    if (haloMat.current) haloMat.current.opacity = 0.3 + 0.7 * fly
  })

  return (
    <>
      <Backdrop bg="#02030a" fog="#04061a" near={6} far={20} />
      <ambientLight intensity={0.5} color="#7f88d8" />
      <pointLight ref={light} position={[0, 2.2, 0]} color="#cfe9ff" distance={26} decay={2} />
      <Stars radius={30} depth={10} count={350} factor={2} saturation={0} fade speed={0} />

      {/* floor and round wall */}
      <mesh rotation-x={-Math.PI / 2}>
        <circleGeometry args={[RADIUS, 48]} />
        <meshLambertMaterial color="#0c1030" />
      </mesh>
      <mesh position={[0, 3, 0]}>
        <cylinderGeometry args={[RADIUS, RADIUS, 6, 48, 1, true]} />
        <meshLambertMaterial color="#0a0d2c" side={THREE.BackSide} />
      </mesh>
      {[1.6, 3.4, 5.4, RADIUS - 0.1].map((r) => (
        <mesh key={r} rotation-x={-Math.PI / 2} position={[0, 0.01, 0]}>
          <torusGeometry args={[r, 0.02, 6, 80]} />
          <meshBasicMaterial color={glow('#7dd3fc', 1.8)} toneMapped={false} />
        </mesh>
      ))}

      {/* the pedestal */}
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.75, 0.95, 1, 32]} />
        <meshLambertMaterial color="#141a42" />
      </mesh>
      <mesh position={[0, 1.01, 0]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.7, 32]} />
        <meshBasicMaterial color={glow('#c4b5fd', 2)} toneMapped={false} />
      </mesh>
      <sprite ref={halo} position={[0, 1.75, 0]}>
        <spriteMaterial ref={haloMat} map={soft} color="#cfe9ff" transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>

      {ids.map((id, i) => (
        <Card key={id} id={id} i={i} n={ids.length} motionOff={motionOff} />
      ))}
    </>
  )
}
