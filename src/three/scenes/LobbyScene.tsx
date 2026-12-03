import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Billboard, Stars, Text, useCursor } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useT } from '../../i18n'
import { goScene } from '../../lib/scenes'
import { useMuseumStore } from '../../store/useMuseumStore'
import { useUiStore } from '../../store/useUiStore'
import { burstApi } from '../burst'
import { cine, easeInOut } from '../cine'
import { Curator } from '../Curator'
import { FONT_URL } from '../font'
import { Bursts } from '../Particles'
import { softTexture } from '../textures'
import { Backdrop } from './common'
import { glow, setFov } from './helpers'

const R = 14
const VAULT_Z = -13.2
const LOCKED = new THREE.Color('#ff6b9a')
const OPEN = new THREE.Color('#7dd3fc')

/** Circular entrance hall: desk, the Curator and the round vault door. */
export function LobbyScene({ motionOff }: { motionOff: boolean }) {
  const t = useT()
  const { camera } = useThree()
  const vaultUnlocked = useMuseumStore((s) => s.vaultUnlocked)
  const [curatorHover, setCuratorHover] = useState(false)
  const [vaultHover, setVaultHover] = useState(false)
  useCursor(curatorHover || vaultHover)

  const door = useRef<THREE.Group>(null)
  const rings = [useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null)]
  const ringMats = [useRef<THREE.MeshBasicMaterial>(null), useRef<THREE.MeshBasicMaterial>(null), useRef<THREE.MeshBasicMaterial>(null)]
  const cavity = useRef<THREE.MeshBasicMaterial>(null)
  const holos = useRef<THREE.Group>(null)
  const bursted = useRef(false)
  const hubMat = useRef<THREE.MeshBasicMaterial>(null)
  const soft = useMemo(() => softTexture(), [])
  const col = useMemo(() => new THREE.Color(), [])
  const look = useMemo(() => new THREE.Vector3(), [])
  const strips = useRef<THREE.InstancedMesh>(null)

  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    const c = new THREE.Color()
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2
      m.makeTranslation(Math.sin(a) * (R - 0.4), 3.6, Math.cos(a) * (R - 0.4))
      strips.current?.setMatrixAt(i, m)
      strips.current?.setColorAt(i, c.set(i % 2 ? '#7dd3fc' : '#c4b5fd').multiplyScalar(1.8))
    }
    if (strips.current) {
      strips.current.instanceMatrix.needsUpdate = true
      if (strips.current.instanceColor) strips.current.instanceColor.needsUpdate = true
    }
  }, [])

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const time = motionOff ? 0 : clock.elapsedTime

    if (cine.vaultOpening && cine.vaultT < 1) {
      cine.vaultT = Math.min(1, cine.vaultT + dt / 4)
      if (cine.vaultT > 0.45 && !bursted.current) {
        bursted.current = true
        for (const dx of [-2, 0, 2]) burstApi.spawn(dx, 4.2, VAULT_Z + 1, '#9be7ff', 90)
      }
      if (cine.vaultT >= 1) goScene('hall', 'light')
    }
    const o = vaultUnlocked && !cine.vaultOpening ? 1 : easeInOut(Math.max(0, (cine.vaultT - 0.25) / 0.55))
    const spin = cine.vaultOpening ? 1 + cine.vaultT * 5 : 0.18

    rings.forEach((r, i) => {
      if (r.current) r.current.rotation.z += dt * spin * (i % 2 ? -1 : 1) * (0.6 + i * 0.4)
    })
    const base = vaultUnlocked || cine.vaultOpening ? OPEN : LOCKED
    ringMats.forEach((m, i) => m.current?.color.copy(col.copy(base).multiplyScalar(2 + (vaultHover ? 1 : 0) + i * 0.1)))
    hubMat.current?.color.copy(col.copy(base).multiplyScalar(2.4))
    if (door.current) {
      door.current.position.x = -o * 9.5
      door.current.rotation.z = o * 2.4
    }
    if (cavity.current) cavity.current.opacity = 0.15 + o * 0.85
    if (holos.current) holos.current.rotation.y = time * 0.12

    // camera: idle drift, then through the open vault
    const p = easeInOut(Math.max(0, (cine.vaultT - 0.4) / 0.6))
    camera.position.set(Math.sin(time * 0.1) * 1.0 * (1 - p), 1.8, THREE.MathUtils.lerp(13, -15, p))
    look.set(0, 2.8 - p * 0.6, -6 + p * -14)
    camera.lookAt(look)
    setFov(camera, 60 + 24 * Math.sin(Math.PI * p))
  })

  const enter = () => {
    if (useMuseumStore.getState().vaultUnlocked) goScene('hall', 'light')
    else useUiStore.getState().setPanel('vault')
  }

  return (
    <>
      <Backdrop bg="#04050d" fog="#080b1f" near={14} far={50} />
      <ambientLight intensity={0.45} color="#8a93d6" />
      <pointLight position={[-6, 8, 2]} intensity={140} distance={32} decay={2} color="#7dd3fc" />
      <pointLight position={[6, 8, 2]} intensity={140} distance={32} decay={2} color="#b69cff" />
      <pointLight position={[0, 8, -9]} intensity={110} distance={26} decay={2} color="#ffd9a0" />
      <Stars radius={90} depth={30} count={500} factor={3} saturation={0} fade speed={0} />
      <Bursts motionOff={motionOff} />

      {/* floor and walls */}
      <mesh rotation-x={-Math.PI / 2}>
        <circleGeometry args={[R, 72]} />
        <meshLambertMaterial color="#0b0e22" />
      </mesh>
      {[R - 0.2, 9.5, 5].map((r, i) => (
        <mesh key={r} rotation-x={-Math.PI / 2} position={[0, 0.02, 0]}>
          <torusGeometry args={[r, 0.04, 6, 96]} />
          <meshBasicMaterial color={glow(i === 1 ? '#c4b5fd' : '#7dd3fc', 1.6)} toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[0, 5, 0]}>
        <cylinderGeometry args={[R, R, 10, 72, 1, true]} />
        <meshLambertMaterial color="#0d1126" side={THREE.BackSide} />
      </mesh>
      <instancedMesh ref={strips} args={[undefined, undefined, 18]}>
        <boxGeometry args={[0.12, 6, 0.12]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      {/* welcome desk */}
      <group position={[0, 0, 2]}>
        <mesh position={[0, 0.5, 0]}>
          <boxGeometry args={[5, 1, 1.6]} />
          <meshLambertMaterial color="#10142e" />
        </mesh>
        <mesh position={[0, 1.03, 0]}>
          <boxGeometry args={[5.04, 0.05, 1.64]} />
          <meshBasicMaterial color={glow('#7dd3fc', 2)} toneMapped={false} />
        </mesh>
        <Text font={FONT_URL} position={[0, 0.55, 0.82]} fontSize={0.28} color={glow('#9be7ff', 2)} anchorY="middle">
          {t.lobbyTitle.toUpperCase()}
        </Text>
      </group>

      {/* the Curator (click to talk) */}
      <group
        onClick={(e) => {
          e.stopPropagation()
          useUiStore.getState().setPanel('curator')
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          setCuratorHover(true)
        }}
        onPointerOut={() => setCuratorHover(false)}
      >
        <Curator position={[-4.2, 2.7, 3.2]} hovered={curatorHover} motionOff={motionOff} />
        <mesh position={[-4.2, 2.7, 3.2]}>
          <sphereGeometry args={[1.5, 8, 8]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        <mesh position={[-4.2, 0.3, 3.2]}>
          <cylinderGeometry args={[0.7, 0.9, 0.6, 24]} />
          <meshLambertMaterial color="#10142e" />
        </mesh>
        <Billboard position={[-4.2, 4.3, 3.2]}>
          <Text font={FONT_URL} fontSize={0.3} color={glow('#c4b5fd', 2.2)} anchorY="middle">
            {t.curatorName}
          </Text>
        </Billboard>
      </group>

      {/* the vault: glowing rings, round door that rolls aside */}
      <group position={[0, 4.2, VAULT_Z]}>
        <mesh position={[0, 0, -0.5]}>
          <circleGeometry args={[3.9, 56]} />
          <meshBasicMaterial ref={cavity} map={soft} color="#cfe9ff" transparent opacity={0.15} toneMapped={false} />
        </mesh>
        <group
          ref={door}
          onClick={(e) => {
            e.stopPropagation()
            enter()
          }}
          onPointerOver={(e) => {
            e.stopPropagation()
            setVaultHover(true)
          }}
          onPointerOut={() => setVaultHover(false)}
        >
          <mesh>
            <circleGeometry args={[4, 56]} />
            <meshStandardMaterial color="#161c44" metalness={0.7} roughness={0.45} />
          </mesh>
          {[3.7, 3.0, 2.3].map((r, i) => (
            <mesh key={r} ref={rings[i]} position={[0, 0, 0.05 + i * 0.01]}>
              <torusGeometry args={[r, 0.12 - i * 0.025, 8, 80, i === 1 ? Math.PI * 1.7 : Math.PI * 2]} />
              <meshBasicMaterial ref={ringMats[i]} toneMapped={false} />
            </mesh>
          ))}
          <mesh position={[0, 0, 0.1]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.75, 0.75, 0.3, 24]} />
            <meshBasicMaterial ref={hubMat} toneMapped={false} />
          </mesh>
          {Array.from({ length: 8 }, (_, i) => (
            <mesh key={i} position={[Math.cos((i / 8) * 6.283) * 1.5, Math.sin((i / 8) * 6.283) * 1.5, 0.08]} rotation-z={(i / 8) * 6.283}>
              <boxGeometry args={[1.2, 0.07, 0.04]} />
              <meshBasicMaterial color={glow('#c4b5fd', 1.4)} toneMapped={false} />
            </mesh>
          ))}
        </group>
      </group>

      {/* floating holograms of years */}
      <group ref={holos}>
        {[2026, 2030, 2035, 2040, 2046].map((y, i) => {
          const a = (i / 5) * Math.PI * 2
          return (
            <Billboard key={y} position={[Math.sin(a) * 9, 3.2 + (i % 2) * 1.4, Math.cos(a) * 9]}>
              <Text font={FONT_URL} fontSize={0.7} color={glow('#9be7ff', 1.8)} fillOpacity={0.7} anchorY="middle">
                {String(y)}
              </Text>
            </Billboard>
          )
        })}
      </group>
    </>
  )
}
