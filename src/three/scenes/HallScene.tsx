import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Text, useCursor } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { getExhibit } from '../../data/exhibits'
import { HALL_IDS } from '../../data/hall'
import { useT } from '../../i18n'
import { goScene, leaveMuseum, openStation } from '../../lib/scenes'
import { useExitOpen } from '../../lib/progress'
import { useMuseumStore } from '../../store/useMuseumStore'
import { isModalOpen, useUiStore } from '../../store/useUiStore'
import { cine, easeInOut } from '../cine'
import { FONT_URL } from '../font'
import { Blink, BlobShadow, Block, Rotor, Tag } from '../kit'
import { nav } from '../nav'
import { PAL, bevel, lamp, matte, metal } from '../palette'
import { Bench, LitSign, Poster, PottedPlant, SecurityCamera, VentFan, WallClock } from '../props'
import { emojiTexture } from '../textures'
import { ARCHIVE_DOOR, BRIDGE_Z, HALL_Z, HD, HH, HW, LOBBY_Y, MACHINES, PLINTHS } from './arrivalLayout'
import { WALK_LEN, pointAt, walkCurve } from './promenade'

const MISSION_OF: Record<string, string> = { wall: 'incident', terminal: 'message', salon: 'salon' }

/** Pointer helpers: hover state + cursor. */
function useHover() {
  const [hover, setHover] = useState(false)
  useCursor(hover)
  const bind = {
    onPointerOver: (e: { stopPropagation: () => void }) => {
      e.stopPropagation()
      setHover(true)
    },
    onPointerOut: () => setHover(false),
  }
  return [hover, bind] as const
}
/** Clicks that are not the end of a drag, and not behind an open dialog. */
const canClick = () => {
  const u = useUiStore.getState()
  return !nav.dragged && !isModalOpen(u) && !u.openId && !cine.archiveOpening
}

/** True while the camera is within `dist` of the object (labels only show up close, like in a real room). */
function useNear(ref: RefObject<THREE.Object3D | null>, dist: number) {
  const [near, setNear] = useState(false)
  const p = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ camera }) => {
    if (!ref.current) return
    ref.current.getWorldPosition(p)
    const n = camera.position.distanceTo(p) < dist
    if (n !== near) setNear(n)
  })
  return near
}

/* ------------------------------------------------------------------ exhibits */

/** The past, as objects: small low-poly models that sit in the glass cases. */
function PastObject({ id, icon, motionOff }: { id: string; icon: string; motionOff: boolean }) {
  const tex = useMemo(() => emojiTexture(icon), [icon])
  if (id === 'p2007-iphone') {
    return (
      <Rotor position={[0, 1.55, 0]} speed={0.35} motionOff={motionOff}>
        <Block size={[0.3, 0.56, 0.05]} color="#1d1530" r={0.04} />
        <mesh position={[0, 0.02, 0.027]} material={lamp('#2f8f8a')}>
          <planeGeometry args={[0.24, 0.42]} />
        </mesh>
        <mesh position={[0, -0.23, 0.027]} material={lamp('#4c3d70')}>
          <circleGeometry args={[0.025, 8]} />
        </mesh>
      </Rotor>
    )
  }
  if (id === 'p2016-alphago') {
    const stones: [number, number, boolean][] = [
      [-0.2, -0.1, true], [0.1, 0.15, false], [0.2, -0.2, true], [-0.05, 0.25, false], [0.25, 0.05, true], [-0.25, 0.2, false], [0, -0.05, true],
    ]
    return (
      <group position={[0, 1.2, 0]} rotation-y={0.4}>
        <Block size={[0.72, 0.1, 0.72]} color="#c08a4f" r={0.02} />
        {[-0.24, -0.08, 0.08, 0.24].map((k) => (
          <group key={k}>
            <mesh position={[k, 0.052, 0]} material={matte('#7a5232')}>
              <boxGeometry args={[0.008, 0.002, 0.64]} />
            </mesh>
            <mesh position={[0, 0.052, k]} material={matte('#7a5232')}>
              <boxGeometry args={[0.64, 0.002, 0.008]} />
            </mesh>
          </group>
        ))}
        {stones.map(([x, z, dark], i) => (
          <mesh key={i} position={[x, 0.07, z]} scale={[1, 0.45, 1]} material={matte(dark ? PAL.night : '#e8e0ff')}>
            <sphereGeometry args={[0.045, 8, 5]} />
          </mesh>
        ))}
      </group>
    )
  }
  if (id === 'p2020-alphafold') {
    return (
      <Rotor position={[0, 1.2, 0]} speed={0.3} motionOff={motionOff}>
        {Array.from({ length: 14 }, (_, k) => {
          const a = k * 0.9
          return (
            <mesh key={k} position={[Math.cos(a) * 0.17, 0.08 + k * 0.042, Math.sin(a) * 0.17]} material={matte(k % 3 ? PAL.amber : PAL.lavender)}>
              <icosahedronGeometry args={[0.055, 0]} />
            </mesh>
          )
        })}
      </Rotor>
    )
  }
  return (
    <sprite position={[0, 1.55, 0]} scale={[0.55, 0.55, 0.55]}>
      <spriteMaterial map={tex} transparent depthWrite={false} />
    </sprite>
  )
}

const glass = new THREE.MeshStandardMaterial({ color: '#cfe9ff', roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false })

/** One exhibit on its island: the past in a glass case, the future as a framed vision. A lectern says what it is. */
function Exhibit({ id, motionOff }: { id: string; motionOff: boolean }) {
  const ex = getExhibit(id)!
  const p = PLINTHS[id]
  const future = ex.era === 'future'
  const tone = future ? PAL.cyan : PAL.amber
  const [hover, bind] = useHover()
  const open = useUiStore((s) => s.openId === id || s.focusedId === id)
  const seen = useMuseumStore((s) => !!s.visited[id])
  // the story's exhibits call softly until they have been read
  const calling = useMuseumStore((s) => !!ex.lore && !s.missions.pattern && !s.visited[id])
  const icon = useRef<THREE.Sprite>(null)
  const ring = useMemo(() => new THREE.MeshBasicMaterial({ color: tone, transparent: true, opacity: 0.4 }), [tone])
  const beam = useMemo(
    () => new THREE.MeshBasicMaterial({ color: tone, transparent: true, opacity: 0.05, depthWrite: false, side: THREE.DoubleSide }),
    [tone],
  )
  const tex = useMemo(() => emojiTexture(ex.icon), [ex.icon])

  useFrame(({ clock }) => {
    const t = motionOff ? 0 : clock.elapsedTime
    if (icon.current) icon.current.position.y = 0.15 + Math.sin(t * 1.1 + p.x) * 0.04
    const pulse = calling ? 0.45 + 0.35 * Math.sin(t * 2.4) : 0.2
    ring.opacity = hover || open ? 0.95 : pulse
    beam.opacity = hover || open ? 0.09 : 0.05
  })

  return (
    <group
      position={[p.x, 0, p.z]}
      rotation-y={p.r}
      onClick={(e) => {
        e.stopPropagation()
        if (canClick()) useUiStore.getState().setOpenId(id)
      }}
      {...bind}
    >
      {/* the island */}
      <mesh position={[0, 0.07, 0]} material={matte(future ? '#3a3166' : '#45336b')}>
        <cylinderGeometry args={[1.5, 1.58, 0.14, 10]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.145, 0]} material={ring}>
        <ringGeometry args={[1.32, 1.45, 30]} />
      </mesh>
      <BlobShadow position={[0, 0.15, 0]} size={[2, 2]} opacity={0.4} />
      {/* a soft cone of light from the ceiling (no bloom: a translucent cone) */}
      <mesh position={[0, HH - 2.6, 0]} material={beam}>
        <coneGeometry args={[1.3, 4.8, 12, 1, true]} />
      </mesh>
      <mesh position={[0, HH - 0.12, 0]} material={lamp(tone)}>
        <cylinderGeometry args={[0.22, 0.22, 0.06, 10]} />
      </mesh>

      {future ? (
        <group position={[0, 0.14, -0.2]}>
          {/* a framed vision on a freestanding panel */}
          {[-0.75, 0.75].map((x) => (
            <Block key={x} size={[0.08, 1.0, 0.08]} color={PAL.metalLight} position={[x, 0.5, 0]} r={0.02} metallic />
          ))}
          <Block size={[1.8, 2.2, 0.14]} color={PAL.metal} position={[0, 2.0, 0]} r={0.05} metallic />
          <mesh position={[0, 2.0, 0.075]} material={lamp(tone)}>
            <planeGeometry args={[1.62, 2.02]} />
          </mesh>
          <mesh position={[0, 2.0, 0.08]} material={lamp('#1c2440')}>
            <planeGeometry args={[1.5, 1.9]} />
          </mesh>
          <group position={[0, 2.15, 0.09]}>
            <sprite ref={icon} scale={[0.85, 0.85, 0.85]}>
              <spriteMaterial map={tex} transparent depthWrite={false} />
            </sprite>
          </group>
          <Text font={FONT_URL} position={[0, 1.3, 0.09]} fontSize={0.2} letterSpacing={0.06} color={tone} anchorY="middle">
            {String(ex.year)}
          </Text>
        </group>
      ) : (
        <group position={[0, 0.14, -0.15]}>
          {/* plinth + glass case */}
          <Block size={[0.95, 0.95, 0.95]} color={PAL.concreteLight} position={[0, 0.48, 0]} r={0.06} />
          <Block size={[1.05, 0.08, 1.05]} color={PAL.trim} position={[0, 0.98, 0]} r={0.03} />
          <PastObject id={id} icon={ex.icon} motionOff={motionOff} />
          <mesh position={[0, 1.48, 0]} material={glass}>
            <boxGeometry args={[0.9, 0.9, 0.9]} />
          </mesh>
          <Block size={[0.96, 0.06, 0.96]} color={PAL.metalLight} position={[0, 1.95, 0]} r={0.02} metallic />
        </group>
      )}

      {/* the lectern, angled toward the walkway */}
      <group position={[0.85, 0.14, 1.05]} rotation-y={-0.3}>
        <Block size={[0.08, 0.8, 0.08]} color={PAL.metalLight} position={[0, 0.4, 0]} r={0.02} metallic />
        <group position={[0, 0.88, 0]} rotation-x={-0.6}>
          <Block size={[0.95, 0.52, 0.05]} color={PAL.metal} r={0.03} metallic />
          <mesh position={[0, 0.23, 0.03]} material={lamp(tone)}>
            <planeGeometry args={[0.95, 0.04]} />
          </mesh>
          <Text font={FONT_URL} position={[-0.38, 0.1, 0.03]} fontSize={0.15} color={tone} anchorX="left" anchorY="middle">
            {String(ex.year)}
          </Text>
          {seen && (
            <Text font={FONT_URL} position={[0.38, 0.1, 0.03]} fontSize={0.06} color={PAL.lavender} anchorX="right" anchorY="middle">
              SEEN
            </Text>
          )}
          <Text font={FONT_URL} position={[-0.38, -0.1, 0.03]} fontSize={0.065} maxWidth={0.8} color="#e4dcff" anchorX="left" anchorY="middle">
            {ex.title.en}
          </Text>
        </group>
      </group>
    </group>
  )
}

/* ------------------------------------------------------------------ installations */

/** The interactive installations (the challenge games), each in a small alcove off the walkway. */
function Machine({ id, active, motionOff }: { id: 'wall' | 'salon' | 'terminal'; active: boolean; motionOff: boolean }) {
  const t = useT()
  const m = MACHINES[id]
  const done = useMuseumStore((s) => !!s.missions[MISSION_OF[id]])
  const [hover, bind] = useHover()
  const root = useRef<THREE.Group>(null)
  const near = useNear(root, 8)
  const color = id === 'terminal' ? PAL.cyan : id === 'wall' ? PAL.lavender : PAL.amber
  const open = () => {
    if (canClick()) openStation(id)
  }
  return (
    <group
      ref={root}
      position={[m.x, 0, m.z]}
      rotation-y={m.r}
      onClick={(e) => {
        e.stopPropagation()
        open()
      }}
      {...bind}
    >
      {/* the alcove: a rug, and a lit sign on the wall behind */}
      <Block size={[3.2, 0.05, 2.6]} color="#3a2a62" position={[0, 0.03, -0.2]} r={0.02} />
      <Block size={[3.0, 0.02, 2.4]} color={hover ? '#5a3f8a' : '#4a3576'} position={[0, 0.065, -0.2]} r={0.01} />
      <LitSign position={[0, 3.5, -2.5]} w={1.8} color={color} />
      <BlobShadow position={[0, 0.07, 0]} size={[2.6, 2.6]} />
      {id === 'wall' && (
        <>
          {/* an arcade cabinet */}
          <Block size={[1.4, 2.4, 1.1]} color={hover ? '#5a3f8a' : PAL.wall} position={[0, 1.2, 0]} r={0.08} />
          <Block size={[1.5, 0.35, 1.2]} color={PAL.trim} position={[0, 2.5, 0]} r={0.05} />
          <mesh position={[0, 1.75, 0.56]} rotation-x={-0.15} material={lamp('#3d2a6e')}>
            <planeGeometry args={[1.05, 0.75]} />
          </mesh>
          <Blink position={[0, 1.75, 0.58]} color={PAL.lavender} size={0.5} period={1.7} duty={0.75} motionOff={motionOff} />
          <Block size={[1.3, 0.12, 0.5]} color={PAL.metal} position={[0, 1.15, 0.65]} r={0.03} metallic />
          <mesh position={[-0.3, 1.27, 0.7]} material={matte(PAL.amber)}>
            <sphereGeometry args={[0.07, 8, 6]} />
          </mesh>
          <mesh position={[0.15, 1.24, 0.72]} material={matte(PAL.cyan)}>
            <cylinderGeometry args={[0.05, 0.05, 0.04, 8]} />
          </mesh>
        </>
      )}
      {id === 'terminal' && (
        <>
          {/* a desk with an old terminal and a humming tower */}
          <Block size={[2, 0.9, 1]} color={PAL.wallDark} position={[0, 0.45, 0]} r={0.06} />
          <Block size={[2.1, 0.1, 1.1]} color={PAL.trim} position={[0, 0.94, 0]} r={0.03} />
          <Block size={[0.9, 0.8, 0.8]} color={hover ? '#5d5584' : PAL.metalLight} position={[0, 1.4, -0.05]} r={0.1} metallic />
          <mesh position={[0, 1.42, 0.36]} material={lamp('#1f5b57')}>
            <planeGeometry args={[0.66, 0.5]} />
          </mesh>
          <Blink position={[-0.15, 1.5, 0.37]} color={PAL.cyan} size={0.16} period={1.0} duty={0.55} motionOff={motionOff} />
          <Block size={[0.8, 0.05, 0.3]} color={PAL.metal} position={[0, 1.02, 0.35]} r={0.02} />
          <Block size={[0.45, 1.1, 0.7]} color={PAL.metal} position={[1.35, 0.55, 0]} r={0.05} metallic />
          <Blink position={[1.35, 0.9, 0.36]} color={PAL.cyan} size={0.05} period={0.6} duty={0.5} motionOff={motionOff} />
          <Blink position={[1.35, 0.8, 0.36]} color={PAL.amber} size={0.05} period={1.3} duty={0.4} motionOff={motionOff} />
        </>
      )}
      {id === 'salon' && (
        <>
          {/* a round table with a slowly turning wheel */}
          <mesh position={[0, 0.5, 0]} material={matte(PAL.wallDark)}>
            <cylinderGeometry args={[0.35, 0.5, 1, 10]} />
          </mesh>
          <mesh position={[0, 1.04, 0]} material={matte(hover ? '#7a5fbf' : PAL.trim)}>
            <cylinderGeometry args={[1.0, 1.0, 0.12, 14]} />
          </mesh>
          <Rotor position={[0, 1.14, 0]} speed={0.5} motionOff={motionOff}>
            {Array.from({ length: 8 }, (_, k) => (
              <mesh key={k} rotation-y={(k / 8) * Math.PI * 2} material={matte(k % 2 ? PAL.amber : PAL.wall)}>
                <cylinderGeometry args={[0.7, 0.7, 0.04, 8, 1, false, 0, Math.PI / 4]} />
              </mesh>
            ))}
            <mesh position={[0, 0.06, 0]} material={metal(PAL.metalLight)}>
              <cylinderGeometry args={[0.12, 0.12, 0.1, 8]} />
            </mesh>
          </Rotor>
          {[-1, 1].map((s) => (
            <Block key={s} size={[0.45, 0.5, 0.45]} color={PAL.metal} position={[s * 1.25, 0.25, 0.3]} r={0.06} metallic />
          ))}
        </>
      )}
      {active && near && (
        <Tag position={[0, 0.5, 1.5]} tone={done ? 'plain' : 'action'} onClick={open}>
          {t.stations[id].name}
          {done ? ' · seen' : id === 'salon' ? ' · optional' : ''}
        </Tag>
      )}
    </group>
  )
}

/* ------------------------------------------------------------------ the last door */

/** The door at the end of the walk: it opens onto the last room once everything has been remembered. */
function ArchiveDoor({ active, motionOff }: { active: boolean; motionOff: boolean }) {
  const exitOpen = useExitOpen()
  const [hover, bind] = useHover()
  const slab = useRef<THREE.Group>(null)
  const root = useRef<THREE.Group>(null)
  const near = useNear(root, 9)
  const frame = useMemo(() => new THREE.MeshStandardMaterial({ color: PAL.trim, roughness: 0.8, flatShading: true }), [])
  const cyan = useMemo(() => new THREE.Color(PAL.cyan), [])
  const behind = useMemo(() => new THREE.MeshBasicMaterial({ color: '#1a1230' }), [])
  const warm = useMemo(() => new THREE.Color('#bff6f2'), [])
  const dark = useMemo(() => new THREE.Color('#1a1230'), [])
  const [opening, setOpening] = useState(false)

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.1) // real time down to 10 fps: a slow device skips frames instead of playing in slow motion
    if (cine.archiveOpening !== opening) setOpening(cine.archiveOpening)
    if (cine.archiveOpening && cine.archiveT < 1) cine.archiveT = Math.min(1, cine.archiveT + dt / 3.2)
    if (cine.archiveOpening && cine.archiveT >= 0.85) goScene('archive', 'light')
    const o = easeInOut(Math.min(1, cine.archiveT / 0.6))
    if (slab.current) slab.current.position.y = 2.1 + o * 4.2
    behind.color.copy(dark).lerp(warm, o)
    const pulse = exitOpen && !motionOff ? 0.25 + 0.2 * Math.sin(clock.elapsedTime * 2) : exitOpen ? 0.35 : 0
    frame.emissive.copy(cyan).multiplyScalar(hover && exitOpen ? 0.6 : pulse)
  })

  const open = () => {
    if (exitOpen && canClick()) leaveMuseum()
  }
  return (
    <group
      ref={root}
      position={[ARCHIVE_DOOR.x, 0, ARCHIVE_DOOR.z]}
      onClick={(e) => {
        e.stopPropagation()
        open()
      }}
      {...bind}
    >
      <mesh position={[0, 2.1, -0.05]} material={behind}>
        <planeGeometry args={[2.8, 4.2]} />
      </mesh>
      <mesh position={[-1.7, 2.3, 0.1]} geometry={bevel(0.6, 4.6, 0.5, 0.06)} material={frame} />
      <mesh position={[1.7, 2.3, 0.1]} geometry={bevel(0.6, 4.6, 0.5, 0.06)} material={frame} />
      <mesh position={[0, 4.7, 0.1]} geometry={bevel(4, 0.6, 0.5, 0.06)} material={frame} />
      <Text font={FONT_URL} position={[0, 4.7, 0.37]} fontSize={0.34} letterSpacing={0.12} color={PAL.night} anchorY="middle">
        2046
      </Text>
      <group ref={slab} position={[0, 2.1, 0.05]}>
        <Block size={[2.8, 4.2, 0.25]} color={PAL.metalLight} r={0.05} metallic />
        {[-1, 0, 1].map((k) => (
          <Block key={k} size={[2.4, 0.08, 0.05]} color={PAL.metal} position={[0, k * 1.2, 0.15]} r={0.02} />
        ))}
      </group>
      {active && near && exitOpen && !opening && (
        <Tag position={[0, 1.2, 0.8]} tone="action" onClick={open}>
          Open the last door →
        </Tag>
      )}
      {active && near && !exitOpen && <Tag position={[0, 1.6, 0.5]}>2046 · not yet open</Tag>}
    </group>
  )
}

/* ------------------------------------------------------------------ the walkway */

/** The raised walkway: deck segments, guide lights along its edges (amber before 2026, cyan after), and the bridge rails. */
function Walkway() {
  const deck = useRef<THREE.InstancedMesh>(null)
  const lights = useRef<THREE.InstancedMesh>(null)
  const rails = useRef<THREE.InstancedMesh>(null)
  const STEP = 0.5
  const n = Math.ceil(WALK_LEN / STEP)

  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    const c = new THREE.Color()
    const p = new THREE.Vector3()
    const q = new THREE.Vector3()
    const side = new THREE.Vector3()
    let li = 0
    let ri = 0
    for (let i = 0; i < n; i++) {
      const s = (i + 0.5) * STEP
      pointAt(s, p)
      walkCurve.getTangentAt(Math.min(1, s / WALK_LEN), q)
      const yaw = Math.atan2(q.x, q.z)
      o.position.set(p.x, p.y / 2, p.z)
      o.rotation.set(0, yaw, 0)
      o.scale.set(1, p.y, 1)
      o.updateMatrix()
      deck.current?.setMatrixAt(i, o.matrix)
      deck.current?.setColorAt(i, c.set(i % 2 ? PAL.concreteLight : '#5d4888'))
      side.set(q.z, 0, -q.x).normalize()
      const after = p.z < BRIDGE_Z
      if (i % 2 === 0) {
        for (const k of [-1, 1]) {
          o.position.set(p.x + side.x * k * 0.98, p.y - 0.07, p.z + side.z * k * 0.98)
          o.scale.set(1, 1, 1)
          o.updateMatrix()
          lights.current?.setMatrixAt(li, o.matrix)
          lights.current?.setColorAt(li, c.set(after ? PAL.cyan : PAL.amber))
          li++
        }
      }
      // the bridge: rails on both sides where the deck humps
      if (Math.abs(p.z - BRIDGE_Z) < 2.4) {
        const p2 = pointAt(s + STEP, new THREE.Vector3())
        for (const k of [-1, 1]) {
          const a = new THREE.Vector3(p.x + side.x * k * 0.9, p.y + 0.85, p.z + side.z * k * 0.9)
          const b = new THREE.Vector3(p2.x + side.x * k * 0.9, p2.y + 0.85, p2.z + side.z * k * 0.9)
          o.position.copy(a).add(b).multiplyScalar(0.5)
          o.lookAt(b)
          o.scale.set(1, 1, a.distanceTo(b) + 0.02)
          o.updateMatrix()
          rails.current?.setMatrixAt(ri++, o.matrix)
          if (i % 2 === 0) {
            o.position.set(a.x, p.y + 0.42, a.z)
            o.rotation.set(0, 0, 0)
            o.scale.set(0.8, 14, 0.8)
            o.updateMatrix()
            rails.current?.setMatrixAt(ri++, o.matrix)
          }
        }
      }
    }
    for (const m of [deck.current, lights.current, rails.current]) {
      if (!m) continue
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
    if (lights.current) lights.current.count = li
    if (rails.current) rails.current.count = ri
  }, [n])

  return (
    <>
      <instancedMesh ref={deck} args={[bevel(1.9, 1, STEP + 0.04, 0.03), matte('#ffffff'), n]} />
      <instancedMesh ref={lights} args={[undefined, lamp('#ffffff'), n + 2]}>
        <boxGeometry args={[0.06, 0.05, 0.22]} />
      </instancedMesh>
      <instancedMesh ref={rails} args={[undefined, metal(PAL.metalLight), 64]}>
        <boxGeometry args={[0.06, 0.06, 1]} />
      </instancedMesh>
    </>
  )
}

/* ------------------------------------------------------------------ the hall */

/** The hall: one long gallery crossed by a winding walkway, the past before the 2026 bridge, the future after it. */
export function HallRoom({ motionOff, active }: { motionOff: boolean; active: boolean }) {
  const tiles = useRef<THREE.InstancedMesh>(null)
  const COLS = 8
  const ROWS = 15

  // tell the overlays the hall is ready
  useEffect(() => {
    if (!active) return
    nav.introDone = true
    useUiStore.setState({ introDone: true })
    return () => {
      nav.introDone = false
      useUiStore.setState({ introDone: false })
    }
  }, [active])

  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    const c = new THREE.Color()
    let n = 0
    for (let ix = 0; ix < COLS; ix++) {
      for (let iz = 0; iz < ROWS; iz++) {
        m.makeTranslation(-HW / 2 + 1 + ix * 2, 0.02, -HD / 2 + (iz + 0.5) * (HD / ROWS))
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

  const half = (HD / 2 - BRIDGE_Z) / 2 // length of the "before" half
  const halfF = (HD / 2 + BRIDGE_Z) / 2 // ...and of the "after" half
  const opening = 1.75 // the doorway from the lobby's hatch
  return (
    <group position={[0, LOBBY_Y, HALL_Z]}>
      {/* floor */}
      <Block size={[HW + 0.6, 0.5, HD + 0.6]} color={PAL.wallDark} position={[0, -0.25, 0]} r={0.12} />
      <instancedMesh ref={tiles} args={[bevel(1.94, 0.06, HD / ROWS - 0.06, 0.02), matte('#ffffff'), COLS * ROWS]} />

      {/* walls and ceiling */}
      <Block size={[HW + 1, HH, 0.5]} color={PAL.wall} position={[0, HH / 2, -HD / 2 - 0.25]} r={0.1} />
      <Block size={[0.5, HH, HD]} color="#3f2b63" position={[-HW / 2 - 0.25, HH / 2, 0]} r={0.1} />
      <Block size={[0.5, HH, HD]} color="#3f2b63" position={[HW / 2 + 0.25, HH / 2, 0]} r={0.1} />
      {/* the front wall, with the round doorway we came through */}
      <group position={[0, 0, HD / 2 + 0.25]}>
        <Block size={[HW / 2 - opening + 0.5, HH, 0.5]} color={PAL.wall} position={[-(HW / 2 + opening) / 2 - 0.25, HH / 2, 0]} r={0.1} />
        <Block size={[HW / 2 - opening + 0.5, HH, 0.5]} color={PAL.wall} position={[(HW / 2 + opening) / 2 + 0.25, HH / 2, 0]} r={0.1} />
        <Block size={[opening * 2 + 0.2, HH - 2.5 - opening, 0.5]} color={PAL.wall} position={[0, (HH + 2.5 + opening) / 2, 0]} r={0.05} />
        <Block size={[opening * 2 + 0.2, 2.5 - opening, 0.5]} color={PAL.wall} position={[0, (2.5 - opening) / 2, 0]} r={0.05} />
        <mesh position={[0, 2.5, 0]}>
          <ringGeometry args={[opening - 0.05, opening + 0.8, 12]} />
          <meshStandardMaterial color={PAL.metalLight} side={THREE.DoubleSide} flatShading roughness={0.6} metalness={0.4} />
        </mesh>
        {/* seen from the lobby side the doorway is dark (it matches the open hatch) */}
        <mesh position={[0, 2.5, 0.4]} material={lamp('#120c22')}>
          <circleGeometry args={[opening + 0.1, 12]} />
        </mesh>
      </group>
      <Block size={[HW + 1, 0.4, HD + 1]} color="#251a3d" position={[0, HH + 0.2, 0]} r={0.05} />
      {Array.from({ length: 7 }, (_, k) => (
        <Block key={k} size={[HW, 0.3, 0.4]} color={PAL.trim} position={[0, HH - 0.12, -HD / 2 + 2.5 + k * 4]} r={0.04} />
      ))}

      {/* light strips along the bottom of the walls: amber before 2026, cyan after */}
      {[-1, 1].map((k) => (
        <group key={k}>
          <mesh position={[k * (HW / 2 - 0.02), 0.32, HD / 2 - half]} rotation-y={-k * (Math.PI / 2)} material={lamp(PAL.amber)}>
            <planeGeometry args={[half * 2 - 0.4, 0.06]} />
          </mesh>
          <mesh position={[k * (HW / 2 - 0.02), 0.32, -HD / 2 + halfF]} rotation-y={-k * (Math.PI / 2)} material={lamp(PAL.cyan)}>
            <planeGeometry args={[halfF * 2 - 0.4, 0.06]} />
          </mesh>
        </group>
      ))}
      <Text font={FONT_URL} position={[-HW / 2 + 0.02, 4.9, 6.5]} rotation-y={Math.PI / 2} fontSize={0.5} letterSpacing={0.14} color={PAL.amber} anchorY="middle">
        BEFORE · 2006–2026
      </Text>
      <Text font={FONT_URL} position={[HW / 2 - 0.02, 4.9, -6.5]} rotation-y={-Math.PI / 2} fontSize={0.5} letterSpacing={0.14} color={PAL.cyan} anchorY="middle">
        AFTER · 2026–2046
      </Text>

      {/* the 2026 line: a glowing channel across the floor, crossed by the bridge */}
      <Block size={[HW, 0.04, 0.7]} color={PAL.night} position={[0, 0.03, BRIDGE_Z]} r={0.01} />
      <mesh position={[0, 0.06, BRIDGE_Z]} rotation-x={-Math.PI / 2} material={lamp(PAL.lavender)}>
        <planeGeometry args={[HW - 0.2, 0.18]} />
      </mesh>
      <Text font={FONT_URL} position={[-4.6, 0.07, BRIDGE_Z + 0.75]} rotation-x={-Math.PI / 2} fontSize={0.3} letterSpacing={0.1} color={PAL.lavender} anchorY="middle">
        2026 · YOU ARE HERE
      </Text>
      <pointLight position={[0, 1.6, BRIDGE_Z]} color={PAL.lavender} intensity={6} distance={7} decay={2} />

      {/* overall light: warm over the past, cold over the future */}
      <pointLight position={[0, 5.2, 8]} color={PAL.amber} intensity={30} distance={16} decay={2} />
      <pointLight position={[0, 5.2, -6.5]} color={PAL.cyan} intensity={26} distance={16} decay={2} />

      <Walkway />
      {HALL_IDS.map((id) => (
        <Exhibit key={id} id={id} motionOff={motionOff} />
      ))}
      <Machine id="wall" active={active} motionOff={motionOff} />
      <Machine id="terminal" active={active} motionOff={motionOff} />
      <Machine id="salon" active={active} motionOff={motionOff} />
      <ArchiveDoor active={active} motionOff={motionOff} />

      {/* a lived-in museum */}
      <Bench position={[-HW / 2 + 0.6, 0, BRIDGE_Z]} rotation={[0, Math.PI / 2, 0]} />
      <Bench position={[HW / 2 - 0.6, 0, BRIDGE_Z]} rotation={[0, -Math.PI / 2, 0]} />
      <Poster position={[-HW / 2 + 0.05, 2.6, 6.2]} rotation={[0, Math.PI / 2, 0]} color={PAL.amber} w={1.1} h={1.5} />
      <Poster position={[HW / 2 - 0.05, 2.6, 2.4]} rotation={[0, -Math.PI / 2, 0]} color={PAL.trim} />
      <Poster position={[-HW / 2 + 0.05, 2.6, -12.5]} rotation={[0, Math.PI / 2, 0]} color={PAL.cyan} w={1} h={1.3} />
      <Poster position={[-3.6, 2.8, -HD / 2 + 0.05]} color={PAL.lavender} w={1} h={1.3} />
      <Poster position={[3.6, 2.8, -HD / 2 + 0.05]} color={PAL.cyan} w={1} h={1.3} />
      <WallClock position={[HW / 2 - 0.05, 3.6, -0.6]} rotation={[0, -Math.PI / 2, 0]} motionOff={motionOff} />
      <VentFan position={[-HW / 2 + 0.1, 4.8, -1.5]} rotation={[0, Math.PI / 2, 0]} motionOff={motionOff} />
      <SecurityCamera position={[HW / 2 - 0.3, 5.6, HD / 2 - 1]} rotation={[0, -2.4, 0]} motionOff={motionOff} />
      <SecurityCamera position={[-HW / 2 + 0.3, 5.6, -HD / 2 + 1]} rotation={[0, 0.8, 0]} motionOff={motionOff} />
      <PottedPlant position={[-HW / 2 + 0.8, 0, HD / 2 - 0.8]} s={1.2} />
      <PottedPlant position={[HW / 2 - 0.8, 0, HD / 2 - 0.8]} s={1.2} />
      <PottedPlant position={[-2.6, 0, -HD / 2 + 0.8]} />
      <PottedPlant position={[2.6, 0, -HD / 2 + 0.8]} />
      <PottedPlant position={[-HW / 2 + 0.7, 0, BRIDGE_Z + 1.7]} />
      <PottedPlant position={[HW / 2 - 0.7, 0, BRIDGE_Z - 1.7]} />
    </group>
  )
}
