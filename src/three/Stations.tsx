import { useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Text, useCursor } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { STATIONS, stationView, type Station } from '../data/stations'
import { useT } from '../i18n'
import { forTroika } from '../lib/text'
import { openStation } from '../lib/scenes'
import { useFragments } from '../lib/progress'
import { useMuseumStore } from '../store/useMuseumStore'
import { isModalOpen, useUiStore } from '../store/useUiStore'
import { Curator } from './Curator'
import { FONT_URL } from './font'
import { glow } from './scenes/helpers'

type Glow = RefObject<number>

/** Basic material whose brightness follows the station's hover glow. */
function GlowMat({ color, glow: g, k = 1.6 }: { color: string; glow: Glow; k?: number }) {
  const ref = useRef<THREE.MeshBasicMaterial>(null)
  const base = useMemo(() => new THREE.Color(color), [color])
  useFrame(() => ref.current?.color.copy(base).multiplyScalar(k * (1 + g.current * 0.9)))
  return <meshBasicMaterial ref={ref} toneMapped={false} />
}

const BODY = '#14183a'

function Arcade({ st, g, motionOff }: { st: Station; g: Glow; motionOff: boolean }) {
  const screen = useRef<THREE.MeshBasicMaterial>(null)
  const c = useMemo(() => new THREE.Color(st.color), [st.color])
  useFrame(({ clock }) => {
    const f = motionOff ? 1 : 0.7 + 0.3 * Math.sin(clock.elapsedTime * 23) * Math.sin(clock.elapsedTime * 7)
    screen.current?.color.copy(c).multiplyScalar(0.55 * f * (1 + g.current))
  })
  return (
    <group>
      <mesh position={[0, 1.2, 0]}>
        <boxGeometry args={[1.5, 2.4, 1.1]} />
        <meshLambertMaterial color={BODY} />
      </mesh>
      {[-0.76, 0.76].map((x) => (
        <mesh key={x} position={[x, 1.2, 0]}>
          <boxGeometry args={[0.06, 2.3, 1.12]} />
          <GlowMat color={st.color} glow={g} />
        </mesh>
      ))}
      <mesh position={[0, 1.7, 0.56]} rotation-x={-0.18}>
        <planeGeometry args={[1.15, 0.95]} />
        <meshBasicMaterial ref={screen} toneMapped={false} />
      </mesh>
      <Text font={FONT_URL} position={[0, 1.72, 0.59]} rotation-x={-0.18} fontSize={0.2} color={glow('#ffffff', 1.5)} anchorY="middle">
        {st.id === 'wall' ? '▒▒ OUBLI ▒▒' : 'JACKPOT'}
      </Text>
      <mesh position={[0, 0.95, 0.5]} rotation-x={-0.5}>
        <boxGeometry args={[1.5, 0.12, 0.7]} />
        <meshLambertMaterial color="#1c2150" />
      </mesh>
      {[-0.3, 0.3].map((x) => (
        <mesh key={x} position={[x, 1.08, 0.55]}>
          <sphereGeometry args={[0.07, 12, 12]} />
          <GlowMat color={st.color} glow={g} k={2.2} />
        </mesh>
      ))}
    </group>
  )
}

function Casino({ st, g, motionOff }: { st: Station; g: Glow; motionOff: boolean }) {
  const wheel = useRef<THREE.Group>(null)
  const ball = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    const t = motionOff ? 0 : clock.elapsedTime
    if (wheel.current) wheel.current.rotation.y = t * 0.9
    if (ball.current) ball.current.position.set(Math.cos(-t * 2.6) * 0.72, 0.04, Math.sin(-t * 2.6) * 0.72)
  })
  return (
    <group>
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[1.5, 1.5, 0.9, 40]} />
        <meshLambertMaterial color={BODY} />
      </mesh>
      <mesh position={[0, 0.92, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[1.5, 0.05, 6, 64]} />
        <GlowMat color={st.color} glow={g} />
      </mesh>
      <mesh position={[0, 0.91, 0]}>
        <cylinderGeometry args={[1.4, 1.4, 0.03, 40]} />
        <meshLambertMaterial color="#0b3d2e" />
      </mesh>
      <group position={[0, 1.1, 0]}>
        <group ref={wheel}>
          <mesh rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.85, 0.07, 8, 48]} />
            <GlowMat color={st.color} glow={g} />
          </mesh>
          {Array.from({ length: 8 }, (_, i) => (
            <mesh key={i} rotation-y={(i / 8) * Math.PI}>
              <boxGeometry args={[1.7, 0.03, 0.05]} />
              <GlowMat color="#ffffff" glow={g} k={1.1} />
            </mesh>
          ))}
          <mesh>
            <sphereGeometry args={[0.14, 12, 12]} />
            <GlowMat color={st.color} glow={g} k={2.4} />
          </mesh>
        </group>
        <mesh ref={ball}>
          <sphereGeometry args={[0.06, 10, 10]} />
          <meshBasicMaterial color={glow('#ffffff', 2)} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}

function Terminal({ st, g, motionOff }: { st: Station; g: Glow; motionOff: boolean }) {
  const cursor = useRef<THREE.Mesh & { fillOpacity: number }>(null)
  useFrame(({ clock }) => {
    if (cursor.current) cursor.current.fillOpacity = motionOff || Math.floor(clock.elapsedTime * 2) % 2 === 0 ? 1 : 0
  })
  return (
    <group>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[2.2, 0.9, 1.1]} />
        <meshLambertMaterial color={BODY} />
      </mesh>
      <mesh position={[0, 1.55, -0.1]}>
        <boxGeometry args={[1.6, 1.2, 0.9]} />
        <meshLambertMaterial color="#1a1f48" />
      </mesh>
      <mesh position={[0, 1.58, 0.36]}>
        <planeGeometry args={[1.35, 0.95]} />
        <meshBasicMaterial color="#020805" />
      </mesh>
      <Text font={FONT_URL} position={[-0.6, 1.9, 0.37]} fontSize={0.09} color={glow(st.color, 1.8)} anchorX="left" anchorY="top" maxWidth={1.2}>
        {'> archives.open()\n> curl -sL musee-futurs-\n   oublies.vercel.app'}
      </Text>
      <Text ref={cursor} font={FONT_URL} position={[-0.6, 1.36, 0.37]} fontSize={0.12} color={glow(st.color, 2)} anchorX="left" anchorY="top">
        █
      </Text>
      <mesh position={[0, 1.55, -0.1]}>
        <boxGeometry args={[1.64, 0.03, 0.92]} />
        <GlowMat color={st.color} glow={g} />
      </mesh>
    </group>
  )
}

function Board({ st, g }: { st: Station; g: Glow }) {
  const t = useT()
  const lang = useMuseumStore((s) => s.language)
  const { list } = useFragments()
  return (
    <group>
      {[-1.6, 1.6].map((x) => (
        <mesh key={x} position={[x, 0.9, -0.1]}>
          <boxGeometry args={[0.1, 1.8, 0.1]} />
          <meshLambertMaterial color={BODY} />
        </mesh>
      ))}
      <mesh position={[0, 2.5, -0.05]}>
        <planeGeometry args={[3.8, 2.7]} />
        <GlowMat color={st.color} glow={g} k={1.3} />
      </mesh>
      <mesh position={[0, 2.5, 0]}>
        <planeGeometry args={[3.6, 2.5]} />
        <meshBasicMaterial color="#070a1c" />
      </mesh>
      <Text font={FONT_URL} position={[0, 3.55, 0.02]} fontSize={0.17} color={glow(st.color, 2)} anchorY="middle">
        {forTroika(t.journalTitle).toUpperCase()}
      </Text>
      {list.map(({ fragment, found }, i) => (
        <Text
          key={fragment.id}
          font={FONT_URL}
          position={[-1.65, 3.2 - i * 0.36, 0.02]}
          fontSize={0.125}
          maxWidth={3.3}
          anchorX="left"
          anchorY="middle"
          color={found ? glow('#4ee08f', 1.8) : '#c9cdea'}
        >
          {found ? `[x] ${forTroika(fragment.title[lang])}` : '[ ] ???'}
        </Text>
      ))}
    </group>
  )
}

function StationObject({ st, motionOff }: { st: Station; motionOff: boolean }) {
  const t = useT()
  const [hover, setHover] = useState(false)
  const g = useRef(0)
  const panelOpen = useUiStore((s) => s.panel === st.panel)
  const dimmed = useUiStore((s) => s.tourActive)
  const light = useRef<THREE.PointLight>(null)
  const { face } = stationView(st)
  useCursor(hover && !dimmed)

  useFrame((_, rawDt) => {
    g.current += ((hover || panelOpen ? 1 : 0) - g.current) * Math.min(1, Math.min(rawDt, 0.05) * 8)
    if (light.current) light.current.intensity = 10 + g.current * 40
  })

  const open = (e: { stopPropagation: () => void; delta?: number }) => {
    e.stopPropagation()
    const ui = useUiStore.getState()
    if (ui.tourActive || isModalOpen(ui) || (e.delta ?? 0) > 6) return
    openStation(st.id)
  }

  const kind: ReactNode =
    st.id === 'wall' ? (
      <Arcade st={st} g={g} motionOff={motionOff} />
    ) : st.id === 'salon' ? (
      <Casino st={st} g={g} motionOff={motionOff} />
    ) : st.id === 'terminal' ? (
      <Terminal st={st} g={g} motionOff={motionOff} />
    ) : st.id === 'board' ? (
      <Board st={st} g={g} />
    ) : (
      <>
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.8, 1, 0.6, 28]} />
          <meshLambertMaterial color={BODY} />
        </mesh>
        <Curator position={[0, 2.3, 0]} hovered={hover || panelOpen} motionOff={motionOff} />
      </>
    )

  return (
    <group position={[st.x, 0, st.z]} rotation-y={face}>
      {kind}
      <pointLight ref={light} position={[0, 2.4, 1.4]} color={st.color} distance={9} decay={2} />
      {/* floating label */}
      <Text
        font={FONT_URL}
        position={[0, st.id === 'board' ? 4.15 : st.id === 'curator' ? 3.7 : 3.15, 0]}
        fontSize={0.24}
        maxWidth={4}
        textAlign="center"
        color={glow(st.color, 2.1)}
        anchorY="middle"
      >
        {`${st.icon} ${forTroika(t.stations[st.id].name)}`}
      </Text>
      {/* hover glow on the floor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, 0.2]}>
        <ringGeometry args={[1.5, 1.62, 40]} />
        <GlowMat color={st.color} glow={g} k={1.3} />
      </mesh>
      {/* hit area */}
      <mesh
        position={[0, 1.6, 0.2]}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHover(true)
        }}
        onPointerOut={() => setHover(false)}
        onClick={open}
      >
        <boxGeometry args={[st.id === 'board' ? 3.9 : 2.6, st.id === 'board' ? 4 : 3.4, 2]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  )
}

export function Stations({ motionOff }: { motionOff: boolean }) {
  return (
    <>
      {STATIONS.map((st) => (
        <StationObject key={st.id} st={st} motionOff={motionOff} />
      ))}
    </>
  )
}
