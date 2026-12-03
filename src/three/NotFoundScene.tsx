import { useMemo, useRef } from 'react'
import { Stars } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import { mulberry32 } from './textures'

const rnd = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

/** A portal ring that has shattered: arcs drift apart, the core flickers. */
function BrokenPortal({ motionOff }: { motionOff: boolean }) {
  const arcs = useRef<(THREE.Mesh | null)[]>([])
  const core = useRef<THREE.MeshBasicMaterial>(null)
  const shards = useRef<THREE.InstancedMesh>(null)
  const color = useMemo(() => new THREE.Color('#b69cff').multiplyScalar(2.6), [])

  const parts = useMemo(() => {
    const r = mulberry32(404)
    return Array.from({ length: 6 }, (_, i) => ({
      start: (i / 6) * Math.PI * 2 + r() * 0.3,
      arc: 0.55 + r() * 0.35,
      drift: new THREE.Vector3((r() - 0.5) * 0.5, (r() - 0.5) * 0.5, (r() - 0.5) * 0.4),
      spin: (r() - 0.5) * 0.4,
    }))
  }, [])
  const shardData = useMemo(() => {
    const r = mulberry32(7)
    return Array.from({ length: 70 }, () => ({
      a: r() * Math.PI * 2,
      rad: 1.2 + r() * 3.2,
      y: (r() - 0.5) * 3,
      speed: 0.05 + r() * 0.2,
      size: 0.025 + r() * 0.06,
    }))
  }, [])

  useFrame(({ clock }) => {
    const t = motionOff ? 0 : clock.elapsedTime
    parts.forEach((p, i) => {
      const m = arcs.current[i]
      if (!m) return
      const k = 0.5 + 0.5 * Math.sin(t * 0.6 + i)
      m.position.set(p.drift.x * k * 2, p.drift.y * k * 2, p.drift.z * k)
      m.rotation.z = p.spin * t
    })
    if (core.current) {
      // glitchy flicker
      const n = rnd(Math.floor(t * 12))
      core.current.opacity = motionOff ? 0.12 : n > 0.7 ? 0.02 : 0.05 + 0.08 * Math.sin(t * 3) ** 2
    }
    if (shards.current) {
      const m = new THREE.Matrix4()
      shardData.forEach((s, i) => {
        const a = s.a + t * s.speed
        m.makeScale(s.size, s.size, s.size).setPosition(Math.cos(a) * s.rad, s.y + Math.sin(t + i) * 0.1, Math.sin(a) * s.rad * 0.5)
        shards.current!.setMatrixAt(i, m)
      })
      shards.current.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <group position={[0, 2.0, -3.5]}>
      {parts.map((p, i) => (
        <mesh key={i} ref={(el) => (arcs.current[i] = el)} rotation={[0, 0, p.start]}>
          <torusGeometry args={[2.4, 0.09, 8, 40, p.arc]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      ))}
      <mesh>
        <circleGeometry args={[2.3, 48]} />
        <meshBasicMaterial ref={core} color="#7c6bff" transparent opacity={0.08} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <instancedMesh ref={shards} args={[undefined, undefined, shardData.length]}>
        <octahedronGeometry args={[1]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </instancedMesh>
    </group>
  )
}

function Drift({ motionOff }: { motionOff: boolean }) {
  useFrame(({ camera, pointer }) => {
    if (motionOff) return
    camera.position.x += (pointer.x * 0.8 - camera.position.x) * 0.03
    camera.position.y += (pointer.y * 0.5 - camera.position.y) * 0.03
    camera.lookAt(0, 1.4, -3.5)
  })
  return null
}

export default function NotFoundScene({ motionOff }: { motionOff: boolean }) {
  return (
    <div aria-hidden="true" className="absolute inset-0">
      <Canvas3D motionOff={motionOff} />
    </div>
  )
}

function Canvas3D({ motionOff }: { motionOff: boolean }) {
  return (
    <Canvas dpr={[1, 1.5]} gl={{ antialias: false }} camera={{ position: [0, 0, 6], fov: 60 }}>
      <color attach="background" args={['#04050d']} />
      <Stars radius={90} depth={50} count={2500} factor={4} saturation={0} fade speed={motionOff ? 0 : 0.8} />
      <BrokenPortal motionOff={motionOff} />
      <Drift motionOff={motionOff} />
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur intensity={0.9} luminanceThreshold={0.7} luminanceSmoothing={0.2} />
        <Vignette eskil={false} offset={0.25} darkness={0.8} />
      </EffectComposer>
    </Canvas>
  )
}
