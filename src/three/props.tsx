/*
 * Reusable diorama props, built from the kit. Small, cheap, and full of tiny motion:
 * clocks that tick, fans that turn, cameras that watch, lights that are not quite well.
 */
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Blink, BlobShadow, Block, Rotor } from './kit'
import { PAL, lamp, matte, metal } from './palette'

type V3 = [number, number, number]
type P = { position: V3; rotation?: V3; motionOff?: boolean }

export function Bush({ position, s = 1 }: { position: V3; s?: number }) {
  return (
    <group position={position} scale={s}>
      <mesh position={[0, 0.38, 0]} material={matte(PAL.leaf)}>
        <icosahedronGeometry args={[0.5, 0]} />
      </mesh>
      <mesh position={[0.35, 0.28, 0.1]} material={matte('#4a3e7e')}>
        <icosahedronGeometry args={[0.32, 0]} />
      </mesh>
      <BlobShadow position={[0, 0, 0]} size={[1.4, 1.4]} opacity={0.45} />
    </group>
  )
}

export function Rock({ position, s = 1, rot = 0 }: { position: V3; s?: number; rot?: number }) {
  return (
    <mesh position={position} scale={[s, s * 0.7, s]} rotation={[0.3, rot, 0.2]} material={matte(PAL.concrete)}>
      <dodecahedronGeometry args={[0.35, 0]} />
    </mesh>
  )
}

export function Bollard({ position, motionOff }: P) {
  return (
    <group position={position}>
      <Block size={[0.22, 0.7, 0.22]} color={PAL.metalLight} position={[0, 0.35, 0]} r={0.06} metallic />
      <Blink position={[0, 0.62, 0.12]} color={PAL.amber} size={0.07} period={2.4} duty={0.7} phase={position[0] * 0.13} motionOff={motionOff} />
    </group>
  )
}

export function Bench({ position, rotation }: P) {
  return (
    <group position={position} rotation={rotation}>
      <Block size={[1.8, 0.1, 0.55]} color="#7a5a3a" position={[0, 0.48, 0]} r={0.03} />
      <Block size={[1.8, 0.4, 0.08]} color="#7a5a3a" position={[0, 0.78, -0.25]} r={0.03} />
      {[-0.75, 0.75].map((x) => (
        <Block key={x} size={[0.08, 0.48, 0.5]} color={PAL.metal} position={[x, 0.24, 0]} r={0.02} metallic />
      ))}
      <BlobShadow position={[0, 0, 0]} size={[2.2, 1]} opacity={0.4} />
    </group>
  )
}

/** A framed poster: a coloured field, a "title" bar and a few "lines" of text. */
export function Poster({ position, rotation, color = PAL.trim, w = 0.9, h = 1.25 }: P & { color?: string; w?: number; h?: number }) {
  return (
    <group position={position} rotation={rotation}>
      <Block size={[w, h, 0.04]} color={PAL.metal} r={0.02} />
      <Block size={[w - 0.1, h - 0.1, 0.02]} color={color} position={[0, 0, 0.02]} r={0.01} />
      <Block size={[w - 0.3, 0.1, 0.02]} color={PAL.night} position={[0, h / 2 - 0.22, 0.035]} r={0.01} />
      {[0, 1, 2].map((k) => (
        <Block key={k} size={[(w - 0.3) * (k === 2 ? 0.6 : 1), 0.04, 0.02]} color={PAL.lavender} position={[0, -h / 2 + 0.3 + k * 0.1, 0.035]} r={0.005} />
      ))}
    </group>
  )
}

/** A wall clock whose hands turn (a little too fast: time is not quite right in here). */
export function WallClock({ position, rotation, motionOff }: P) {
  const minute = useRef<THREE.Group>(null)
  const hour = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (motionOff) return
    const t = clock.elapsedTime
    if (minute.current) minute.current.rotation.z = -t * 0.5
    if (hour.current) hour.current.rotation.z = -t * 0.04
  })
  return (
    <group position={position} rotation={rotation}>
      <mesh rotation-x={Math.PI / 2} material={metal(PAL.metal)}>
        <cylinderGeometry args={[0.42, 0.42, 0.08, 12]} />
      </mesh>
      <mesh position={[0, 0, 0.045]} material={matte('#e8e0ff')}>
        <circleGeometry args={[0.35, 12]} />
      </mesh>
      <group ref={minute} position={[0, 0, 0.06]}>
        <Block size={[0.03, 0.3, 0.01]} color={PAL.night} position={[0, 0.14, 0]} r={0.005} />
      </group>
      <group ref={hour} position={[0, 0, 0.065]}>
        <Block size={[0.05, 0.2, 0.01]} color={PAL.night} position={[0, 0.09, 0]} r={0.005} />
      </group>
    </group>
  )
}

/** Wall vent with a slowly turning fan behind the grille. */
export function VentFan({ position, rotation, motionOff }: P) {
  return (
    <group position={position} rotation={rotation}>
      <Block size={[0.9, 0.9, 0.16]} color={PAL.metalLight} r={0.05} metallic />
      <mesh position={[0, 0, 0.06]} material={lamp('#140e22')}>
        <circleGeometry args={[0.36, 10]} />
      </mesh>
      <Rotor axis="z" speed={1.6} position={[0, 0, 0.08]} motionOff={motionOff}>
        {[0, 1, 2].map((k) => (
          <Block key={k} size={[0.62, 0.1, 0.02]} color={PAL.metal} rotation={[0, 0, (k * Math.PI) / 3]} r={0.01} />
        ))}
      </Rotor>
      {[-0.2, 0, 0.2].map((y) => (
        <Block key={y} size={[0.8, 0.03, 0.03]} color={PAL.metalLight} position={[0, y, 0.11]} r={0.005} />
      ))}
    </group>
  )
}

/** A security camera that slowly pans, with a red light. Someone is watching. */
export function SecurityCamera({ position, rotation, motionOff }: P) {
  const head = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (!motionOff && head.current) head.current.rotation.y = Math.sin(clock.elapsedTime * 0.35) * 0.7
  })
  return (
    <group position={position} rotation={rotation}>
      <Block size={[0.2, 0.2, 0.3]} color={PAL.metal} position={[0, 0, 0.15]} r={0.03} metallic />
      <group ref={head} position={[0, -0.12, 0.35]}>
        <Block size={[0.26, 0.24, 0.55]} color={PAL.lavender} position={[0, 0, 0.18]} r={0.05} />
        <mesh position={[0, 0, 0.47]} rotation-x={Math.PI / 2} material={lamp('#140e22')}>
          <cylinderGeometry args={[0.08, 0.08, 0.04, 8]} />
        </mesh>
        <Blink position={[0.09, 0.08, 0.46]} color={PAL.red} size={0.04} period={1.4} duty={0.5} motionOff={motionOff} />
      </group>
    </group>
  )
}

export function Extinguisher({ position, rotation }: P) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.3, 0]} material={matte('#c0474f')}>
        <cylinderGeometry args={[0.1, 0.1, 0.55, 8]} />
      </mesh>
      <Block size={[0.12, 0.08, 0.12]} color={PAL.metal} position={[0, 0.62, 0]} r={0.02} metallic />
    </group>
  )
}

export function PottedPlant({ position, s = 1 }: { position: V3; s?: number }) {
  return (
    <group position={position} scale={s}>
      <mesh position={[0, 0.25, 0]} material={matte('#8a6a4a')}>
        <cylinderGeometry args={[0.28, 0.22, 0.5, 8]} />
      </mesh>
      {[0, 1, 2, 3, 4].map((k) => {
        const a = (k / 5) * Math.PI * 2
        return (
          <mesh key={k} position={[Math.cos(a) * 0.12, 0.75, Math.sin(a) * 0.12]} rotation={[Math.cos(a) * 0.5, 0, Math.sin(a) * -0.5]} material={matte(k % 2 ? PAL.leaf : '#5a4e92')}>
            <coneGeometry args={[0.1, 0.7, 4]} />
          </mesh>
        )
      })}
      <BlobShadow position={[0, 0, 0]} size={[0.9, 0.9]} opacity={0.4} />
    </group>
  )
}

export function Crate({ position, s = 1, color = '#8a6a3a', rot = 0 }: { position: V3; s?: number; color?: string; rot?: number }) {
  return (
    <group position={position} rotation-y={rot}>
      <Block size={[0.7 * s, 0.6 * s, 0.6 * s]} color={color} position={[0, 0.3 * s, 0]} r={0.04} />
      <Block size={[0.72 * s, 0.08 * s, 0.62 * s]} color={PAL.metal} position={[0, 0.45 * s, 0]} r={0.02} />
    </group>
  )
}

/** Small electrical box with blinking LEDs. */
export function ConduitBox({ position, rotation, motionOff }: P) {
  return (
    <group position={position} rotation={rotation}>
      <Block size={[0.45, 0.6, 0.18]} color={PAL.metalLight} r={0.04} metallic />
      <Blink position={[-0.1, 0.18, 0.1]} color={PAL.cyan} size={0.05} period={0.9} duty={0.5} phase={position[0]} motionOff={motionOff} />
      <Blink position={[0.08, 0.18, 0.1]} color={PAL.amber} size={0.05} period={2.1} duty={0.3} phase={position[1]} motionOff={motionOff} />
      <Block size={[0.3, 0.04, 0.02]} color={PAL.night} position={[0, -0.1, 0.1]} r={0.005} />
    </group>
  )
}

/** A glowing sign plate (EXIT, ARCHIVE…), lit from inside. */
export function LitSign({ position, rotation, w = 0.9, color = PAL.cyan }: P & { w?: number; color?: string }) {
  return (
    <group position={position} rotation={rotation}>
      <Block size={[w, 0.3, 0.1]} color={PAL.metal} r={0.03} metallic />
      <mesh position={[0, 0, 0.055]} material={lamp(color)}>
        <planeGeometry args={[w - 0.12, 0.18]} />
      </mesh>
    </group>
  )
}

/** A pendant lamp hanging from a cable. */
export function PendantLamp({ position, cable = 1.2, motionOff }: { position: V3; cable?: number; motionOff?: boolean }) {
  const g = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (!motionOff && g.current) g.current.rotation.z = Math.sin(clock.elapsedTime * 0.7 + position[0]) * 0.04
  })
  return (
    <group ref={g} position={position}>
      <mesh position={[0, -cable / 2, 0]} material={metal(PAL.night)}>
        <cylinderGeometry args={[0.015, 0.015, cable, 4]} />
      </mesh>
      <mesh position={[0, -cable - 0.12, 0]} material={metal(PAL.metalLight)}>
        <coneGeometry args={[0.32, 0.3, 8, 1, true]} />
      </mesh>
      <mesh position={[0, -cable - 0.22, 0]} material={lamp('#ffd9a0')}>
        <sphereGeometry args={[0.1, 8, 6]} />
      </mesh>
    </group>
  )
}
