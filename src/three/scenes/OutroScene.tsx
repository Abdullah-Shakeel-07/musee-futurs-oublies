import { useLayoutEffect, useMemo, useRef } from 'react'
import { Stars } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { cine } from '../cine'
import { mulberry32 } from '../textures'
import { Portal } from '../Portal'
import { Backdrop } from './common'
import { setFov } from './helpers'

const N = 280
const FAR = -160

/** The museum dissolves into stars; light streaks rush past as the years count back. */
export function OutroScene({ motionOff }: { motionOff: boolean }) {
  const { camera } = useThree()
  const mesh = useRef<THREE.InstancedMesh>(null)
  const data = useMemo(() => {
    const r = mulberry32(2046)
    return Array.from({ length: N }, () => {
      const a = r() * Math.PI * 2
      const rad = 2 + r() * 26
      return { x: Math.cos(a) * rad, y: Math.sin(a) * rad * 0.6 + 1.7, z: FAR * r(), v: 0.6 + r() * 0.8 }
    })
  }, [])
  const m = useMemo(() => new THREE.Matrix4(), [])
  const sc = useMemo(() => new THREE.Vector3(), [])
  const pos = useMemo(() => new THREE.Vector3(), [])
  const quat = useMemo(() => new THREE.Quaternion(), [])

  useLayoutEffect(() => {
    const c = new THREE.Color()
    const palette = ['#7dd3fc', '#ffffff', '#c4b5fd']
    data.forEach((_, i) => mesh.current?.setColorAt(i, c.set(palette[i % 3]).multiplyScalar(2)))
    if (mesh.current?.instanceColor) mesh.current.instanceColor.needsUpdate = true
  }, [data])

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1) // real time down to 10 fps: a slow device skips frames instead of playing in slow motion
    const speed = motionOff ? 0 : 6 + 70 * Math.pow(1 - Math.min(1, cine.outroT), 2)
    data.forEach((d, i) => {
      d.z += speed * d.v * dt
      if (d.z > 4) d.z = FAR
      const len = 0.5 + speed * 0.045
      sc.set(1, 1, len)
      m.compose(pos.set(d.x, d.y, d.z), quat, sc)
      mesh.current?.setMatrixAt(i, m)
    })
    if (mesh.current) mesh.current.instanceMatrix.needsUpdate = true
    camera.position.set(0, 1.7, 0)
    camera.lookAt(0, 1.7, -20)
    setFov(camera, 60 + 28 * Math.pow(1 - Math.min(1, cine.outroT), 2))
  })

  return (
    <>
      <Backdrop bg="#02030a" fog="#02030a" near={40} far={170} />
      <Stars radius={120} depth={60} count={3200} factor={5} saturation={0} fade speed={motionOff ? 0 : 0.8} />
      <instancedMesh ref={mesh} args={[undefined, undefined, N]} frustumCulled={false}>
        <boxGeometry args={[0.025, 0.025, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <Portal position={[0, 1.7, -24]} radius={4.2} colorA="#ffffff" colorB="#7dd3fc" alpha={0.45} motionOff={motionOff} />
    </>
  )
}
