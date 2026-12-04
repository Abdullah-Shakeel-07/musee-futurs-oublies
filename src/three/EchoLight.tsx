import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useUiStore } from '../store/useUiStore'

/** ÉCHO in 3D: a tiny glowing light that floats near the camera (brighter when it has something to say). */
export function EchoLight({ motionOff }: { motionOff: boolean }) {
  const { camera } = useThree()
  const group = useRef<THREE.Group>(null)
  const core = useRef<THREE.Mesh>(null)
  const offset = useMemo(() => new THREE.Vector3(), [])
  const color = useMemo(() => new THREE.Color('#7dd3fc').multiplyScalar(3), [])

  useFrame(({ clock }) => {
    const t = motionOff ? 0 : clock.elapsedTime
    offset.set(0.6 + Math.sin(t * 0.9) * 0.03, -0.34 + Math.sin(t * 1.3) * 0.04, -1.4).applyQuaternion(camera.quaternion)
    group.current?.position.copy(camera.position).add(offset)
    const pulsing = useUiStore.getState().echoPulse && !motionOff
    core.current?.scale.setScalar(pulsing ? 1.2 + 0.5 * Math.sin(clock.elapsedTime * 5) : 1)
  })

  return (
    <group ref={group}>
      <mesh ref={core}>
        <sphereGeometry args={[0.03, 12, 12]} />
        <meshBasicMaterial color={color} toneMapped={false} fog={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.075, 12, 12]} />
        <meshBasicMaterial color="#7dd3fc" transparent opacity={0.22} depthWrite={false} toneMapped={false} fog={false} />
      </mesh>
    </group>
  )
}
