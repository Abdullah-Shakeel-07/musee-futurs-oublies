import { useMemo, useRef } from 'react'
import { Stars, Text } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { cine, easeInOut } from '../cine'
import { FONT_URL } from '../font'
import { Blink, BlobShadow, Block, Rotor } from '../kit'
import { PAL, lamp, matte, metal } from '../palette'
import { Bench, Bollard, Bush, Poster, Rock, VentFan } from '../props'


function Tree({ position, s = 1 }: { position: [number, number, number]; s?: number }) {
  return (
    <group position={position} scale={s}>
      <Block size={[0.22, 0.8, 0.22]} color={PAL.metal} position={[0, 0.4, 0]} r={0.03} />
      <mesh position={[0, 1.55, 0]} material={matte(PAL.leaf)}>
        <coneGeometry args={[0.85, 1.7, 6]} />
      </mesh>
      <mesh position={[0, 2.3, 0]} material={matte('#4a3e7e')}>
        <coneGeometry args={[0.55, 1.1, 6]} />
      </mesh>
      <BlobShadow position={[0, 0, 0]} size={[2.2, 2.2]} opacity={0.5} />
    </group>
  )
}

function Lamppost({ x, motionOff }: { x: number; motionOff: boolean }) {
  return (
    <group position={[x, 0, 5.2]}>
      <Block size={[0.14, 2.6, 0.14]} color={PAL.metalLight} position={[0, 1.3, 0]} r={0.03} metallic />
      <Block size={[0.5, 0.18, 0.5]} color={PAL.metal} position={[0, 2.66, 0]} r={0.04} metallic />
      <Blink position={[0, 2.5, 0]} color="#bff3fb" size={0.3} period={7} duty={0.96} phase={x > 0 ? 0.4 : 0} motionOff={motionOff} />
      <BlobShadow position={[0, 0, 0]} size={[1, 1]} opacity={0.45} />
    </group>
  )
}

/**
 * The outside of the museum: a small building on a floating chunk of ground, at night.
 * Part of one connected world (see ArrivalWorld): the stairwell and the lobby are inside the chunk.
 */
export function Exterior({ motionOff }: { motionOff: boolean }) {
  const doorL = useRef<THREE.Group>(null)
  const doorR = useRef<THREE.Group>(null)
  const light = useRef<THREE.PointLight>(null)
  const inside = useMemo(() => new THREE.MeshBasicMaterial({ color: '#3a2a50' }), [])
  const dark = useMemo(() => new THREE.Color('#3a2a50'), [])
  const warm = useMemo(() => new THREE.Color('#ffc58a'), [])
  const deep = useMemo(() => new THREE.Color(PAL.night), [])

  useFrame(() => {
    const open = easeInOut(Math.min(1, cine.doorsT / 0.45))
    if (doorL.current) doorL.current.rotation.y = -open * 1.6
    if (doorR.current) doorR.current.rotation.y = open * 1.6
    inside.color.copy(dark).lerp(warm, 0.35 + open * 0.65)
    // as we reach the doorway it darkens: stepping inside is stepping into the dark
    inside.color.lerp(deep, cine.doorDark)
    if (light.current) light.current.intensity = 6 + open * 60

  })

  return (
    <>
      <Stars radius={120} depth={40} count={350} factor={3} saturation={0} fade speed={0} />

      {/* the floating block of ground */}
      <Block size={[24, 1.6, 17]} color={PAL.ground} position={[0, -0.8, 0]} r={0.25} />
      {/* the chunk is deep: the stairwell and the lobby are hidden inside it */}
      <Block size={[23, 7, 16]} color={PAL.wallDark} position={[0, -5.1, 0]} r={0.3} />
      <Block size={[22, 6, 15.2]} color="#2a1e44" position={[0, -11.6, 0]} r={0.3} />
      <Block size={[20, 3, 14]} color="#241a3c" position={[0, -16, 0]} r={0.3} />
      <Block size={[2.6, 0.08, 7]} color={PAL.concreteLight} position={[0, 0.04, 5.2]} r={0.03} />

      {/* steps up to the portico */}
      <Block size={[9, 0.35, 2.8]} color={PAL.concrete} position={[0, 0.17, 2.6]} r={0.05} />
      <Block size={[8.2, 0.35, 2.2]} color={PAL.concreteLight} position={[0, 0.52, 2.3]} r={0.05} />

      {/* the building */}
      <BlobShadow position={[0, 0, -1.8]} size={[16, 10]} opacity={0.55} />
      <Block size={[13, 5.4, 6.4]} color={PAL.wall} position={[0, 3.4, -2.2]} r={0.12} />
      <Block size={[13.6, 0.5, 7]} color={PAL.trim} position={[0, 6.35, -2.2]} r={0.08} />
      <Block size={[6.4, 1.6, 4]} color={PAL.wallDark} position={[0, 7.4, -2.8]} r={0.1} />
      <Block size={[6.8, 0.3, 4.4]} color={PAL.trim} position={[0, 8.3, -2.8]} r={0.06} />
      {/* rooftop dish, turning slowly */}
      <Block size={[0.25, 1, 0.25]} color={PAL.metalLight} position={[2, 8.9, -3]} r={0.03} metallic />
      <Rotor position={[2, 9.5, -3]} speed={0.25} motionOff={motionOff}>
        <mesh rotation-x={-0.9} material={metal(PAL.metalLight)}>
          <cylinderGeometry args={[0.9, 0.2, 0.35, 8, 1, true]} />
        </mesh>
      </Rotor>
      <Blink position={[2, 10.05, -3]} color={PAL.red} size={0.14} period={2.2} duty={0.25} motionOff={motionOff} />

      {/* portico */}
      {[-4.6, -2, 2, 4.6].map((x) => (
        <Block key={x} size={[0.62, 4.6, 0.62]} color={PAL.concreteLight} position={[x, 3.15, 1.75]} r={0.08} />
      ))}
      <Block size={[10.6, 0.7, 1.5]} color={PAL.trim} position={[0, 5.75, 1.6]} r={0.08} />
      <Text font={FONT_URL} position={[0, 5.75, 2.37]} fontSize={0.34} letterSpacing={0.08} color={PAL.night} anchorY="middle">
        MUSEUM OF FORGOTTEN FUTURES
      </Text>

      {/* windows: warm, one of them not quite well */}
      {[-5.6, -3.3, 3.3, 5.6].map((x, i) =>
        i === 2 ? (
          <Blink key={x} position={[x, 3.8, 1.02]} color={PAL.amber} size={0.9} period={5} duty={0.85} phase={0.3} motionOff={motionOff} />
        ) : (
          <mesh key={x} position={[x, 3.8, 1.02]} material={lamp(i % 2 ? '#d98e3a' : PAL.amber)}>
            <boxGeometry args={[0.9, 1.2, 0.05]} />
          </mesh>
        ),
      )}

      {/* the doorway: two heavy leaves, warm light behind */}
      <mesh position={[0, 2.35, 1.03]} material={inside}>
        <planeGeometry args={[2.6, 3.5]} />
      </mesh>
      <Block size={[3.2, 0.3, 0.4]} color={PAL.metal} position={[0, 4.15, 1.1]} r={0.05} metallic />
      <group ref={doorL} position={[-1.3, 2.35, 1.08]}>
        <Block size={[1.28, 3.5, 0.14]} color={PAL.metalLight} position={[0.64, 0, 0]} r={0.04} metallic />
      </group>
      <group ref={doorR} position={[1.3, 2.35, 1.08]}>
        <Block size={[1.28, 3.5, 0.14]} color={PAL.metalLight} position={[-0.64, 0, 0]} r={0.04} metallic />
      </group>
      <pointLight ref={light} position={[0, 2.4, 3]} color="#ffcf8a" distance={14} decay={2} />

      {/* window frames */}
      {[-5.6, -3.3, 3.3, 5.6].map((x) => (
        <group key={x} position={[x, 3.8, 1.06]}>
          <Block size={[1.04, 0.08, 0.06]} color={PAL.trim} position={[0, 0.64, 0]} r={0.02} />
          <Block size={[1.04, 0.08, 0.06]} color={PAL.trim} position={[0, -0.64, 0]} r={0.02} />
          <Block size={[0.05, 1.2, 0.04]} color={PAL.wallDark} r={0.01} />
          <Block size={[0.9, 0.05, 0.04]} color={PAL.wallDark} r={0.01} />
        </group>
      ))}
      {/* small lamps either side of the door */}
      {[-1.75, 1.75].map((x) => (
        <group key={x} position={[x, 3.3, 1.14]}>
          <Block size={[0.22, 0.32, 0.18]} color={PAL.metal} r={0.04} metallic />
          <mesh position={[0, -0.05, 0.1]} material={lamp('#ffd9a0')}>
            <boxGeometry args={[0.14, 0.18, 0.02]} />
          </mesh>
        </group>
      ))}

      {/* roof: railing, a humming ventilation unit */}
      {[-6, -4.5, -3, -1.5, 0, 1.5, 3, 4.5, 6].map((x) => (
        <Block key={x} size={[0.08, 0.5, 0.08]} color={PAL.metalLight} position={[x, 6.85, 0.95]} r={0.02} metallic />
      ))}
      <Block size={[12.2, 0.06, 0.06]} color={PAL.metalLight} position={[0, 7.1, 0.95]} r={0.02} metallic />
      <Block size={[1.8, 0.9, 1.4]} color={PAL.metalLight} position={[-4.4, 7.05, -3.8]} r={0.08} metallic />
      <VentFan position={[-4.4, 7.52, -3.8]} rotation={[-Math.PI / 2, 0, 0]} motionOff={motionOff} />
      <Block size={[0.9, 0.6, 0.9]} color={PAL.metal} position={[4.6, 6.9, -4.2]} r={0.06} metallic />

      {/* the path: bollards, benches, an information board */}
      {[3.6, 5.2, 6.8, 8.4].flatMap((z) => [-1.7, 1.7].map((x) => <Bollard key={`${x}:${z}`} position={[x, 0, z]} motionOff={motionOff} />))}
      <Bench position={[-5, 0, 6]} rotation={[0, Math.PI / 2, 0]} />
      <Bench position={[5, 0, 6.4]} rotation={[0, -Math.PI / 2, 0]} />
      <group position={[3.4, 0, 7.6]} rotation-y={-0.5}>
        <Block size={[0.1, 1.3, 0.1]} color={PAL.metal} position={[-0.45, 0.65, 0]} r={0.02} metallic />
        <Block size={[0.1, 1.3, 0.1]} color={PAL.metal} position={[0.45, 0.65, 0]} r={0.02} metallic />
        <Poster position={[0, 1.45, 0.02]} color={PAL.lavender} w={1.2} h={0.8} />
      </group>

      {/* planting and stones */}
      <Bush position={[-7.4, 0, 0.6]} s={1.2} />
      <Bush position={[-7.6, 0, -2.6]} />
      <Bush position={[7.3, 0, 0.5]} s={1.1} />
      <Bush position={[7.6, 0, -3]} s={0.9} />
      <Bush position={[-5, 0, 3.4]} s={0.8} />
      <Bush position={[5, 0, 3.4]} s={0.8} />
      <Rock position={[-10.5, 0.15, 7.2]} s={1.4} />
      <Rock position={[11, 0.12, -1.5]} s={1.1} rot={1} />
      <Rock position={[-11, 0.1, -7]} s={0.9} rot={2} />
      <Rock position={[10.6, 0.1, 7.6]} s={0.7} rot={0.5} />
      <Rock position={[-2.5, -3.6, 7.9]} s={1.6} />
      <Rock position={[6, -3.9, 7.8]} s={1.2} rot={1.3} />

      <Lamppost x={-2.6} motionOff={motionOff} />
      <Lamppost x={2.6} motionOff={motionOff} />
      <Tree position={[-9.5, 0, 4.5]} s={1.1} />
      <Tree position={[-10, 0, -4.5]} s={1.3} />
      <Tree position={[9.2, 0, 5.2]} />
      <Tree position={[9.8, 0, -5]} s={1.4} />
      <Tree position={[-7, 0, 6.8]} s={0.8} />
    </>
  )
}
