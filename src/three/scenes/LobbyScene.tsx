import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useCursor } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ECHO_NAME, UI } from '../../data/story'
import { echoSay } from '../../lib/echo'
import { unlockVaultFlow } from '../../lib/scenes'
import { cine, easeInOut } from '../cine'
import { Blink, BlobShadow, Block, Tag } from '../kit'
import { BACK, D, H, HATCH, LOBBY_Y, W } from './arrivalLayout'
import { PAL, bevel, lamp, matte, metal } from '../palette'
import { Crate, LitSign, Poster, PottedPlant, SecurityCamera, WallClock } from '../props'


const smoothstep = (x: number) => {
  const t = Math.max(0, Math.min(1, x))
  return t * t * (3 - 2 * t)
}

/** The companion from 2046: a small matte device with one cyan eye. */
function EchoDevice({ motionOff, active }: { motionOff: boolean; active: boolean }) {
  const body = useRef<THREE.Group>(null)
  const [hover, setHover] = useState(false)
  useCursor(hover)
  useFrame(({ clock }) => {
    if (!body.current || motionOff) return
    const t = clock.elapsedTime
    body.current.position.y = 1.85 + Math.sin(t * 1.3) * 0.08
    body.current.rotation.y = Math.sin(t * 0.4) * 0.5
  })
  return (
    <group position={[-2.2, 0, 2.6]}>
      <Block size={[0.9, 1, 0.9]} color={PAL.concreteLight} position={[0, 0.5, 0]} r={0.08} />
      <Block size={[1.05, 0.12, 1.05]} color={PAL.trim} position={[0, 1.04, 0]} r={0.04} />
      <BlobShadow position={[0, 0, 0]} size={[1.8, 1.8]} />
      <group
        ref={body}
        position={[0, 1.85, 0]}
        onClick={(e) => {
          e.stopPropagation()
          echoSay('lobby')
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHover(true)
        }}
        onPointerOut={() => setHover(false)}
      >
        <mesh material={matte(hover ? '#d4c8f5' : PAL.lavender)}>
          <icosahedronGeometry args={[0.42, 0]} />
        </mesh>
        <mesh position={[0, 0.02, 0.36]} material={lamp(PAL.cyan)}>
          <sphereGeometry args={[0.09, 8, 6]} />
        </mesh>
      </group>
      {active && <Tag position={[0, 2.75, 0]}>{ECHO_NAME}</Tag>}
    </group>
  )
}

/** The round hatch in the back wall: the way into the museum. */
function Hatch({ motionOff, active }: { motionOff: boolean; active: boolean }) {
  // the hatch is shut every time you arrive; it opens only when you use it
  const unlocked = false
  const [hover, setHover] = useState(false)
  useCursor(hover && !unlocked)
  const door = useRef<THREE.Group>(null)
  const wheel = useRef<THREE.Group>(null)
  const behind = useMemo(() => new THREE.MeshBasicMaterial({ color: '#1a1228' }), [])
  const rim = useMemo(() => new THREE.MeshStandardMaterial({ color: PAL.trim, roughness: 0.8, flatShading: true }), [])
  const warm = useMemo(() => new THREE.Color('#ffd9a0'), [])
  const dark = useMemo(() => new THREE.Color('#1a1228'), [])
  const amber = useMemo(() => new THREE.Color(PAL.amber), [])

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1) // real time down to 10 fps: a slow device skips frames instead of playing in slow motion
    if (cine.vaultOpening && cine.vaultT < 1) {
      cine.vaultT = Math.min(1, cine.vaultT + dt / 3.6)
    }
    const v = cine.vaultT
    const spin = easeInOut(Math.min(1, v / 0.35))
    const swing = easeInOut(Math.max(0, Math.min(1, (v - 0.3) / 0.35)))
    if (wheel.current) wheel.current.rotation.z = -spin * Math.PI * 2.5
    if (door.current) door.current.rotation.y = -swing * 1.9
    // light spills through as it opens, then the opening darkens as we step into it
    behind.color.copy(dark).lerp(warm, swing * (1 - smoothstep((v - 0.6) / 0.3)))
    // the frame warms up under the pointer
    rim.emissive.copy(amber).multiplyScalar(hover && !unlocked ? 0.35 : 0)
  })

  const [opening, setOpening] = useState(false)
  const enter = () => {
    if (cine.vaultOpening) return
    setOpening(true)
    unlockVaultFlow()
  }

  return (
    <group position={HATCH}>
      {/* the light beyond */}
      <mesh position={[0, 0, -0.2]} material={behind}>
        <circleGeometry args={[1.75, 12]} />
      </mesh>
      {/* frame */}
      <mesh rotation-x={Math.PI / 2} material={rim}>
        <cylinderGeometry args={[2.25, 2.25, 0.36, 12, 1, true]} />
      </mesh>
      <mesh position={[0, 0, 0.1]} material={rim}>
        <ringGeometry args={[1.8, 2.3, 12]} />
      </mesh>
      {/* the door, hinged on its left edge */}
      <group ref={door} position={[-1.78, 0, 0.12]}>
        <group
          position={[1.78, 0, 0]}
          onClick={(e) => {
            e.stopPropagation()
            enter()
          }}
          onPointerOver={(e) => {
            e.stopPropagation()
            setHover(true)
          }}
          onPointerOut={() => setHover(false)}
        >
          <mesh rotation-x={Math.PI / 2} material={metal(hover && !unlocked ? '#5d5584' : PAL.metalLight)}>
            <cylinderGeometry args={[1.76, 1.76, 0.3, 12]} />
          </mesh>
          {Array.from({ length: 8 }, (_, k) => {
            const a = (k / 8) * Math.PI * 2
            return <Block key={k} size={[0.16, 0.16, 0.1]} color={PAL.metal} position={[Math.cos(a) * 1.45, Math.sin(a) * 1.45, 0.18]} r={0.03} metallic />
          })}
          <group ref={wheel} position={[0, 0, 0.24]}>
            <mesh material={metal(PAL.cyan)}>
              <torusGeometry args={[0.62, 0.07, 6, 12]} />
            </mesh>
            {[0, 1].map((k) => (
              <Block key={k} size={[1.24, 0.1, 0.08]} color={PAL.cyan} rotation={[0, 0, (k * Math.PI) / 2]} r={0.03} metallic />
            ))}
          </group>
        </group>
      </group>
      {/* status light: red while sealed */}
      <Block size={[0.6, 0.3, 0.2]} color={PAL.metal} position={[0, 2.65, 0.05]} r={0.04} metallic />
      {unlocked ? (
        <mesh position={[0, 2.65, 0.17]} material={lamp(PAL.amber)}>
          <boxGeometry args={[0.36, 0.14, 0.05]} />
        </mesh>
      ) : (
        <Blink position={[0, 2.65, 0.17]} color={PAL.red} size={0.3} period={1.8} duty={0.3} motionOff={motionOff} />
      )}
      {active && !opening && (
        <Tag position={[0, -1.85, 0.9]} tone="action" onClick={enter}>
          {UI.stepIn.en} →
        </Tag>
      )}
    </group>
  )
}

/** The lobby: a small cutaway room at the bottom of the stairwell. The hatch at the back is the way in. */
/** `active`: the visitor is in the lobby (labels are HTML overlays, so they must not show from elsewhere). */
export function LobbyRoom({ motionOff, active }: { motionOff: boolean; active: boolean }) {
  const tiles = useRef<THREE.InstancedMesh>(null)

  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    const c = new THREE.Color()
    let n = 0
    for (let ix = 0; ix < 7; ix++) {
      for (let iz = 0; iz < 6; iz++) {
        m.makeTranslation(-W / 2 + 1 + ix * 2, 0.02, BACK + 1 + iz * 2)
        tiles.current?.setMatrixAt(n, m)
        tiles.current?.setColorAt(n, c.set((ix + iz) % 2 ? PAL.concrete : '#45336b'))
        n++
      }
    }
    if (tiles.current) {
      tiles.current.instanceMatrix.needsUpdate = true
      if (tiles.current.instanceColor) tiles.current.instanceColor.needsUpdate = true
    }
  }, [])

  return (
    <group position={[0, LOBBY_Y, 0]}>
      <pointLight position={[0, 5.3, BACK + 1.6]} color={PAL.amber} intensity={22} distance={10} decay={2} />
      <pointLight position={[3.4, 2.4, 1.6]} color={PAL.cyan} intensity={8} distance={6} decay={2} />

      {/* floor slab + tiles */}
      <Block size={[W + 0.6, 0.5, D + 0.6]} color={PAL.wallDark} position={[0, -0.25, 0]} r={0.12} />
      <instancedMesh ref={tiles} args={[bevel(1.92, 0.06, 1.92, 0.02), matte('#ffffff'), 42]} />
      {/* painted hazard strip in front of the hatch */}
      <Block size={[4.4, 0.03, 0.3]} color={PAL.amber} position={[0, 0.07, BACK + 1.4]} r={0.01} />

      {/* back and left walls (the other two are cut away) */}
      <Block size={[W, H, 0.5]} color={PAL.wall} position={[0, H / 2, BACK - 0.05]} r={0.1} />
      <Block size={[0.5, H, D]} color="#3d3062" position={[-W / 2 - 0.05, H / 2, 0]} r={0.1} />
      <Block size={[W + 0.2, 0.35, 0.7]} color={PAL.trim} position={[0, H + 0.1, BACK]} r={0.06} />
      <Block size={[0.7, 0.35, D + 0.2]} color={PAL.trim} position={[-W / 2, H + 0.1, 0]} r={0.06} />

      {/* pipes and a cable tray along the back wall */}
      {[4.9, 5.35].map((y, k) => (
        <mesh key={y} position={[2.4, y, BACK + 0.35]} rotation-z={Math.PI / 2} material={metal(k ? PAL.metalLight : PAL.metal)}>
          <cylinderGeometry args={[0.1, 0.1, 9, 6]} />
        </mesh>
      ))}
      <mesh position={[5.6, 2.6, BACK + 0.35]} material={metal(PAL.metal)}>
        <cylinderGeometry args={[0.12, 0.12, 5.2, 6]} />
      </mesh>
      <Block size={[0.5, 0.5, 0.3]} color={PAL.metalLight} position={[5.6, 1.4, BACK + 0.45]} r={0.05} metallic />
      <Blink position={[5.6, 1.55, BACK + 0.62]} color={PAL.cyan} size={0.08} period={1.1} duty={0.5} motionOff={motionOff} />
      <Blink position={[5.6, 1.3, BACK + 0.62]} color={PAL.amber} size={0.08} period={2.3} duty={0.3} phase={0.5} motionOff={motionOff} />

      {/* the lamp over the hatch */}
      <Block size={[1.2, 0.3, 0.6]} color={PAL.metal} position={[0, 5.55, BACK + 0.55]} r={0.05} metallic />
      <mesh position={[0, 5.38, BACK + 0.6]} material={lamp('#ffd9a0')}>
        <boxGeometry args={[1, 0.05, 0.42]} />
      </mesh>

      <Hatch motionOff={motionOff} active={active} />

      {/* archive shelves on the left wall */}
      <group position={[-W / 2 + 0.55, 0, 3.1]}>
        <BlobShadow position={[0.3, 0, 0]} size={[1.6, 4.4]} opacity={0.5} />
        {[0.05, 1.3, 2.55, 3.8].map((y) => (
          <Block key={y} size={[0.7, 0.1, 3.6]} color={PAL.metalLight} position={[0.2, y, 0]} r={0.02} metallic />
        ))}
        {[-1.8, 1.8].map((z) => (
          <Block key={z} size={[0.7, 3.9, 0.1]} color={PAL.metal} position={[0.2, 1.95, z]} r={0.02} metallic />
        ))}
        {Array.from({ length: 9 }, (_, k) => {
          const row = k % 3
          const col = Math.floor(k / 3)
          const colors = [PAL.lavender, PAL.trim, '#8a6a3a']
          return (
            <Block
              key={k}
              size={[0.55, 0.62 + (k % 2) * 0.2, 0.8]}
              color={colors[(k + row) % 3]}
              position={[0.2, 0.45 + row * 1.25 + (k % 2) * 0.1, -1.1 + col * 1.1]}
              r={0.04}
            />
          )
        })}
      </group>

      {/* reception desk with an old screen */}
      <group position={[3.4, 0, 1.2]}>
        <BlobShadow position={[0, 0, 0]} size={[4.2, 2.6]} />
        <Block size={[3.4, 1.05, 1.4]} color={PAL.wallDark} position={[0, 0.52, 0]} r={0.08} />
        <Block size={[3.6, 0.12, 1.6]} color={PAL.trim} position={[0, 1.1, 0]} r={0.04} />
        <Block size={[0.95, 0.8, 0.85]} color={PAL.metalLight} position={[0.4, 1.56, -0.1]} r={0.1} metallic />
        <mesh position={[0.4, 1.58, 0.335]} material={lamp('#2f8a9a')}>
          <boxGeometry args={[0.66, 0.5, 0.02]} />
        </mesh>
        <Blink position={[0.25, 1.62, 0.35]} color={PAL.cyan} size={0.14} period={1.2} duty={0.6} motionOff={motionOff} />
        <Block size={[0.9, 0.06, 0.32]} color={PAL.metal} position={[0.4, 1.19, 0.48]} r={0.02} />
        <Block size={[0.3, 0.42, 0.3]} color={PAL.amber} position={[-1.1, 1.37, 0.1]} r={0.06} />
      </group>

      {/* desk clutter: papers, a mug, a little lamp */}
      <group position={[3.4, 1.17, 1.2]}>
        <Block size={[0.5, 0.02, 0.36]} color="#e8e0ff" position={[-0.5, 0, 0.2]} rotation={[0, 0.2, 0]} r={0.005} />
        <Block size={[0.5, 0.02, 0.36]} color="#cfc4f0" position={[-0.45, 0.02, 0.15]} rotation={[0, -0.15, 0]} r={0.005} />
        <mesh position={[1.25, 0.1, 0.25]} material={matte(PAL.red)}>
          <cylinderGeometry args={[0.08, 0.07, 0.18, 8]} />
        </mesh>
        <Block size={[0.06, 0.5, 0.06]} color={PAL.metal} position={[1.35, 0.25, -0.35]} r={0.02} metallic />
        <mesh position={[1.25, 0.5, -0.35]} rotation-z={0.8} material={metal(PAL.metalLight)}>
          <coneGeometry args={[0.14, 0.2, 6, 1, true]} />
        </mesh>
      </group>
      {/* a cable runs from the desk to the wall */}
      <Block size={[0.06, 0.03, 6]} color={PAL.night} position={[5.6, 0.07, -2.3]} r={0.01} />

      {/* rug in the middle of the room */}
      <Block size={[4.2, 0.03, 2.8]} color={PAL.trim} position={[0, 0.06, 0.6]} r={0.01} />
      <Block size={[3.7, 0.035, 2.3]} color={PAL.wallDark} position={[0, 0.065, 0.6]} r={0.01} />

      {/* walls: a clock running a little fast, a fan, posters, a sign, a camera */}
      <WallClock position={[-W / 2 + 0.22, 4.6, 0.2]} rotation={[0, Math.PI / 2, 0]} motionOff={motionOff} />
      <Poster position={[3.6, 3.4, BACK + 0.24]} color={PAL.trim} w={0.8} h={1.1} />
      <LitSign position={[0, 5.05, BACK + 0.3]} color={PAL.cyan} w={1.4} />
      <SecurityCamera position={[W / 2 - 0.6, 5.5, BACK + 0.35]} rotation={[0, -0.7, 0]} motionOff={motionOff} />

      {/* furniture */}
      <PottedPlant position={[-W / 2 + 0.8, 0, 0.4]} s={1.2} />
      <PottedPlant position={[2.8, 0, BACK + 0.9]} />
      <Crate position={[4.4, 0, -4.6]} />
      <Crate position={[4.5, 0.62, -4.7]} s={0.8} color={PAL.trim} rot={0.3} />
      <Crate position={[3.5, 0, -4.9]} s={0.9} color="#6e5a8a" rot={-0.4} />

      <EchoDevice motionOff={motionOff} active={active} />
    </group>
  )
}
