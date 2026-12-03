import { useMemo, useRef } from 'react'
import { Stars, Text } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { goScene } from '../../lib/scenes'
import { cine, easeInOut } from '../cine'
import { FONT_URL } from '../font'
import { Dust } from '../Particles'
import { softTexture } from '../textures'
import { Backdrop } from './common'
import { glow, setFov } from './helpers'

const WALL = '#0c1026'
const LOOK = new THREE.Vector3()

/** Night facade of the museum: columns, a glowing doorway, the name in light. */
export function EntranceScene({ motionOff }: { motionOff: boolean }) {
  const { camera, size } = useThree()
  // portrait screens: stand further back with a wider lens so the whole facade stays in view
  const narrow = Math.max(0, Math.min(1, (1.2 - size.width / size.height) / 0.7))
  const doorL = useRef<THREE.Group>(null)
  const doorR = useRef<THREE.Group>(null)
  const inner = useRef<THREE.MeshBasicMaterial>(null)
  const beam = useRef<THREE.MeshBasicMaterial>(null)
  const beamMesh = useRef<THREE.Mesh>(null)
  const light = useRef<THREE.PointLight>(null)
  const soft = useMemo(() => softTexture(), [])
  const innerCol = useMemo(() => new THREE.Color(), [])
  const warm = useMemo(() => new THREE.Color('#cfe9ff'), [])
  const columns = useMemo(() => [-10.6, -7.4, -4.4, 4.4, 7.4, 10.6], [])

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const t = motionOff ? 0 : clock.elapsedTime
    if (cine.doorsOpening && cine.doorsT < 1) {
      cine.doorsT = Math.min(1, cine.doorsT + dt / 2.8)
      if (cine.doorsT >= 1) goScene('stairs', 'light')
    }
    const o = easeInOut(cine.doorsT)

    if (doorL.current) doorL.current.rotation.y = o * 1.45
    if (doorR.current) doorR.current.rotation.y = -o * 1.45
    if (inner.current) inner.current.color.copy(innerCol.copy(warm).multiplyScalar(0.45 + o * 2.2))
    if (beamMesh.current) {
      beamMesh.current.scale.set(1 + o * 0.6, Math.max(0.001, o), 1)
      beamMesh.current.position.z = 0.4 + o * 5.5
    }
    if (beam.current) beam.current.opacity = o * 0.85
    if (light.current) light.current.intensity = 12 + o * 500

    camera.position.set(
      Math.sin(t * 0.12) * 1.8,
      THREE.MathUtils.lerp(2.5 + Math.sin(t * 0.2) * 0.15, 1.8, o),
      THREE.MathUtils.lerp(17 + 14 * narrow - Math.sin(t * 0.1) * 0.7, 6.5 + 8 * narrow, o),
    )
    LOOK.set(0, THREE.MathUtils.lerp(4.4, 3.2, o), 0)
    camera.lookAt(LOOK)
    setFov(camera, 56 + 14 * narrow + 12 * o)
  })

  return (
    <>
      <Backdrop fog="#070a1c" near={16 + 18 * narrow} far={70 + 40 * narrow} />
      <ambientLight intensity={0.5} color="#8a93d6" />
      <directionalLight position={[6, 14, 16]} intensity={1.6} color="#9fb4ff" />
      <Stars radius={160} depth={50} count={2600} factor={5} saturation={0} fade speed={motionOff ? 0 : 0.5} />
      <Dust count={160} zFrom={0} zTo={22} width={34} height={11} color="#8fd8ff" size={0.12} motionOff={motionOff} />

      {/* ground */}
      <mesh rotation-x={-Math.PI / 2}>
        <planeGeometry args={[120, 120]} />
        <meshLambertMaterial color="#080b1b" />
      </mesh>
      {/* glowing path to the door */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 9]}>
        <planeGeometry args={[0.16, 18]} />
        <meshBasicMaterial color={glow('#7dd3fc', 1.8)} toneMapped={false} />
      </mesh>

      {/* facade: wall with a doorway cut out of three pieces */}
      <mesh position={[-8.5, 7, -0.6]}>
        <boxGeometry args={[11, 14, 1]} />
        <meshLambertMaterial color={WALL} />
      </mesh>
      <mesh position={[8.5, 7, -0.6]}>
        <boxGeometry args={[11, 14, 1]} />
        <meshLambertMaterial color={WALL} />
      </mesh>
      <mesh position={[0, 11, -0.6]}>
        <boxGeometry args={[6, 6, 1]} />
        <meshLambertMaterial color={WALL} />
      </mesh>
      {/* the light behind the doors */}
      <mesh position={[0, 4, -1.2]}>
        <planeGeometry args={[6, 8]} />
        <meshBasicMaterial ref={inner} toneMapped={false} />
      </mesh>
      <pointLight ref={light} position={[0, 3.5, 2]} color="#cfe9ff" distance={40} decay={1.6} />
      {/* light pouring out over the steps */}
      <mesh ref={beamMesh} rotation-x={-Math.PI / 2} position={[0, 0.06, 0.4]} scale={[1, 0.001, 1]}>
        <planeGeometry args={[7, 12]} />
        <meshBasicMaterial
          ref={beam}
          map={soft}
          color="#cfe9ff"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      {/* glowing doorway frame */}
      {[-3.15, 3.15].map((x) => (
        <mesh key={x} position={[x, 3.9, 0.1]}>
          <boxGeometry args={[0.14, 7.8, 0.14]} />
          <meshBasicMaterial color={glow('#c4b5fd', 2.2)} toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[0, 7.75, 0.1]}>
        <boxGeometry args={[6.44, 0.14, 0.14]} />
        <meshBasicMaterial color={glow('#c4b5fd', 2.2)} toneMapped={false} />
      </mesh>

      {/* the two door leaves, hinged on the outside */}
      <group ref={doorL} position={[-3, 0, 0]}>
        <mesh position={[1.5, 3.6, 0]}>
          <boxGeometry args={[3, 7.2, 0.25]} />
          <meshLambertMaterial color="#10163a" />
        </mesh>
        <mesh position={[1.5, 3.6, 0.14]}>
          <planeGeometry args={[0.06, 6.6]} />
          <meshBasicMaterial color={glow('#c4b5fd', 2)} toneMapped={false} />
        </mesh>
      </group>
      <group ref={doorR} position={[3, 0, 0]}>
        <mesh position={[-1.5, 3.6, 0]}>
          <boxGeometry args={[3, 7.2, 0.25]} />
          <meshLambertMaterial color="#10163a" />
        </mesh>
        <mesh position={[-1.5, 3.6, 0.14]}>
          <planeGeometry args={[0.06, 6.6]} />
          <meshBasicMaterial color={glow('#c4b5fd', 2)} toneMapped={false} />
        </mesh>
      </group>

      {/* columns, cornice, steps */}
      {columns.map((x) => (
        <group key={x} position={[x, 0, 1.4]}>
          <mesh position={[0, 5, 0]}>
            <cylinderGeometry args={[0.55, 0.62, 10, 20]} />
            <meshLambertMaterial color="#141a3d" />
          </mesh>
          <mesh position={[0, 10.15, 0]}>
            <boxGeometry args={[1.5, 0.3, 1.5]} />
            <meshLambertMaterial color="#1a2150" />
          </mesh>
          <mesh position={[0, 0.2, 0]}>
            <boxGeometry args={[1.5, 0.4, 1.5]} />
            <meshLambertMaterial color="#1a2150" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 10.5, 1.4]}>
        <boxGeometry args={[25, 0.7, 2]} />
        <meshLambertMaterial color="#10163a" />
      </mesh>
      <mesh position={[0, 10.1, 2.45]}>
        <boxGeometry args={[25, 0.1, 0.1]} />
        <meshBasicMaterial color={glow('#7dd3fc', 2)} toneMapped={false} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, 0.12 + i * 0.12, 2.6 + (2 - i) * 1.3]}>
          <boxGeometry args={[9 - i * 0.6, 0.24, 1.3]} />
          <meshLambertMaterial color="#10163a" />
        </mesh>
      ))}

      {/* the name, in light */}
      <Text
        font={FONT_URL}
        position={[0, 8.6, 3.0]}
        fontSize={0.95}
        maxWidth={20}
        textAlign="center"
        color={glow('#e4dcff', 2.4)}
        anchorY="middle"
      >
        MUSÉE DES FUTURS OUBLIÉS
      </Text>
    </>
  )
}
