import { useEffect, useMemo, useRef, useState } from 'react'
import { Text, useCursor } from '@react-three/drei'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { useT } from '../i18n'
import { useMotionOff } from '../hooks/useMotionOff'
import { glitch } from '../lib/glitch'
import { forTroika } from '../lib/text'
import { flyToExhibit, nav } from './nav'
import { INITIAL_MEMORY, useMuseumStore } from '../store/useMuseumStore'
import { isModalOpen, useUiStore } from '../store/useUiStore'
import { FONT_URL } from './font'
import { FRAME_H, FRAME_W, FRAME_Y, ROOM_COLORS, type Placed } from './layout'
import { emojiTexture, softTexture } from './textures'

type TextMesh = THREE.Mesh & { fillOpacity: number }

const rnd = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}
const seedOf = (id: string) => [...id].reduce((a, ch) => a + ch.charCodeAt(0), 0)

const GREY = new THREE.Color('#8a8fa3')

export function ExhibitFrame({ placed }: { placed: Placed }) {
  const { exhibit, x, z, side } = placed
  const lang = useMuseumStore((s) => s.language)
  const readable = useMuseumStore((s) => s.readableMode)
  const score = useMuseumStore((s) => s.memory[exhibit.id] ?? INITIAL_MEMORY)
  const filter = useUiStore((s) => s.filter)
  // story exhibits glow amber until they have been read, so the player knows where the thread is
  const hint = useMuseumStore((s) => !!exhibit.lore && !s.missions.pattern && !s.visited[exhibit.id])
  const active = useUiStore((s) => s.focusedId === exhibit.id || s.openId === exhibit.id)
  const motionOff = useMotionOff()
  const t = useT()

  const [hovered, setHovered] = useState(false)
  const isFuture = exhibit.era === 'future'
  const fx = isFuture && !readable // fading + glitch effects (off in readable mode)
  const dimmed = filter !== 'all' && exhibit.room !== filter
  useCursor(hovered && !dimmed)

  const title = exhibit.title[lang]
  const shownTitle = forTroika(fx ? glitch(title, score, exhibit.id) : title)
  const seed = useMemo(() => seedOf(exhibit.id), [exhibit.id])
  const base = useMemo(() => new THREE.Color(ROOM_COLORS[exhibit.room]), [exhibit.room])
  const tmp = useMemo(() => new THREE.Color(), [])
  const icon = useMemo(() => emojiTexture(exhibit.icon), [exhibit.icon])
  useEffect(() => () => icon.dispose(), [icon])
  const soft = useMemo(() => softTexture(), [])

  const outer = useRef<THREE.Group>(null)
  const inner = useRef<THREE.Group>(null)
  const border = useRef<THREE.MeshBasicMaterial>(null)
  const back = useRef<THREE.MeshBasicMaterial>(null)
  const panel = useRef<THREE.MeshBasicMaterial>(null)
  const emoji = useRef<THREE.MeshBasicMaterial>(null)
  const pool = useRef<THREE.MeshBasicMaterial>(null)
  const mist = useRef<THREE.SpriteMaterial>(null)
  const yearText = useRef<THREE.Mesh>(null)
  const titleText = useRef<THREE.Mesh>(null)
  const signText = useRef<THREE.Mesh>(null)
  const signBar = useRef<THREE.MeshBasicMaterial>(null)
  const glow = useRef(0)
  // a just-donated exhibit grows into place
  const fresh = useRef(useUiStore.getState().freshId === exhibit.id)
  const born = useRef<number | null>(null)

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const t = clock.elapsedTime
    const c = fx ? score / 100 : 1 // clarity
    const low = 1 - c

    glow.current += ((hovered || active ? 1 : 0) - glow.current) * Math.min(1, dt * 8)

    let flicker = 1
    let jitter = 0
    if (fx && !motionOff) {
      const n = rnd(Math.floor(t * (5 + low * 9)) + seed)
      if (n < low * 0.5) flicker = 0.25 + 0.5 * rnd(Math.floor(t * 30) + seed * 3)
      if (n > 1 - low * 0.14) jitter = (rnd(Math.floor(t * 40) + seed) - 0.5) * 0.4 * low
    }
    const dim = dimmed ? 0.12 : 1
    const alpha = (fx ? 0.28 + 0.72 * c : 1) * flicker * dim
    const intensity =
      (isFuture ? 0.5 + 1.2 * c : 1.4) * (1 + glow.current * 0.9 + (hint && !motionOff ? 0.35 + 0.3 * Math.sin(t * 2.4) : hint ? 0.5 : 0)) * (dimmed ? 0.3 : 1)

    tmp.copy(base).lerp(GREY, fx ? low : 0)
    if (hint) tmp.set('#ffc857')
    if (border.current) {
      border.current.color.copy(tmp).multiplyScalar(intensity)
      border.current.opacity = alpha
    }
    if (back.current) back.current.opacity = alpha * 0.93
    if (panel.current) {
      panel.current.color.copy(tmp).multiplyScalar(0.12)
      panel.current.opacity = alpha * 0.55
    }
    if (emoji.current) {
      emoji.current.color.setScalar(fx ? 1 - low * 0.55 : 1)
      emoji.current.opacity = alpha
    }
    if (pool.current) {
      pool.current.color.copy(tmp).multiplyScalar(0.9 + glow.current)
      pool.current.opacity = (0.16 + 0.22 * glow.current) * (fx ? 0.35 + 0.65 * c : 1) * dim
    }
    if (mist.current) mist.current.opacity = fx ? low * 0.38 * dim : 0
    if (signBar.current) {
      signBar.current.color.copy(base).multiplyScalar(1.4)
      signBar.current.opacity = (dimmed ? 0.15 : 0.9) * (fx ? 0.45 + 0.55 * c : 1)
    }
    for (const ref of [yearText, titleText, signText]) {
      if (ref.current) (ref.current as TextMesh).fillOpacity = ref === signText ? Math.max(alpha, dimmed ? 0.12 : 0.55) : alpha
    }
    if (inner.current) {
      inner.current.position.x = jitter
      inner.current.scale.x = 1 + jitter * 0.25
    }
    if (outer.current) {
      if (fresh.current && !motionOff) {
        born.current ??= t
        const a = Math.min(1, (t - born.current) / 1.1)
        outer.current.scale.setScalar(Math.max(0.001, 1 - Math.pow(1 - a, 3)))
      }
      outer.current.position.y = FRAME_Y + (motionOff ? 0 : Math.sin(t * 0.8 + seed) * 0.05)
    }
  })

  const open = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    const ui = useUiStore.getState()
    if (dimmed || nav.dragged || e.delta > 6 || ui.tourActive || isModalOpen(ui)) return
    flyToExhibit(exhibit.id)
    useUiStore.getState().setOpenId(exhibit.id)
  }

  return (
    <>
      {/* coloured pool of light on the floor: marks the room */}
      <mesh position={[x - side * 1.6, 0.03, z]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[3.8, 3.8]} />
        <meshBasicMaterial
          ref={pool}
          map={soft}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>

      <group ref={outer} position={[x, FRAME_Y, z]} rotation-y={(-side * Math.PI) / 2}>
        <group ref={inner}>
          <mesh position={[0, 0, -0.06]} renderOrder={1}>
            <planeGeometry args={[FRAME_W + 0.5, FRAME_H + 0.5]} />
            <meshBasicMaterial ref={panel} transparent depthWrite={false} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0, -0.02]} renderOrder={2}>
            <planeGeometry args={[FRAME_W + 0.2, FRAME_H + 0.2]} />
            <meshBasicMaterial ref={border} transparent depthWrite={false} toneMapped={false} />
          </mesh>
          <mesh renderOrder={3}>
            <planeGeometry args={[FRAME_W, FRAME_H]} />
            <meshBasicMaterial ref={back} color="#0a0c1c" transparent depthWrite={false} />
          </mesh>

          <mesh position={[0, 0.55, 0.02]} renderOrder={4}>
            <planeGeometry args={[0.85, 0.85]} />
            <meshBasicMaterial ref={emoji} map={icon} transparent depthWrite={false} />
          </mesh>
          <Text
            ref={yearText}
            renderOrder={5}
            font={FONT_URL}
            position={[0, 0.0, 0.02]}
            fontSize={0.27}
            color={ROOM_COLORS[exhibit.room]}
            anchorY="middle"
          >
            {String(exhibit.year)}
          </Text>
          <Text
            ref={titleText}
            renderOrder={5}
            font={FONT_URL}
            position={[0, -0.2, 0.02]}
            fontSize={0.165}
            maxWidth={FRAME_W - 0.4}
            lineHeight={1.2}
            textAlign="center"
            color="#f1f3ff"
            anchorY="top"
          >
            {shownTitle}
          </Text>

          {/* small floating sign with the room name */}
          <Text
            ref={signText}
            renderOrder={5}
            font={FONT_URL}
            position={[0, FRAME_H / 2 + 0.38, 0.05]}
            fontSize={0.13}
            letterSpacing={0.12}
            color={ROOM_COLORS[exhibit.room]}
            anchorY="middle"
          >
            {forTroika(t.rooms[exhibit.room]).toUpperCase()}
          </Text>
          <mesh position={[0, FRAME_H / 2 + 0.22, 0.03]} renderOrder={4}>
            <planeGeometry args={[0.9, 0.025]} />
            <meshBasicMaterial ref={signBar} transparent depthWrite={false} toneMapped={false} />
          </mesh>

          {/* mist drifting in front of fading memories */}
          <sprite renderOrder={6} position={[0, 0, 0.2]} scale={[FRAME_W * 1.5, FRAME_H * 1.5, 1]}>
            <spriteMaterial ref={mist} map={soft} color="#a99bff" transparent depthWrite={false} />
          </sprite>

          {/* invisible hit area */}
          <mesh
            position={[0, 0, 0.25]}
            onPointerOver={(e) => {
              e.stopPropagation()
              setHovered(true)
            }}
            onPointerOut={() => setHovered(false)}
            onClick={open}
          >
            <planeGeometry args={[FRAME_W + 0.3, FRAME_H + 0.3]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </group>
      </group>
    </>
  )
}
