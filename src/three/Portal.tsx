import { useMemo, useRef } from 'react'
import { Text } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { FONT_URL } from './font'
import { nav } from './nav'

const vertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

const fragmentShader = /* glsl */ `
uniform float uTime;
uniform vec3 uA;
uniform vec3 uB;
uniform float uAlpha;
varying vec2 vUv;
void main() {
  vec2 p = vUv - 0.5;
  float r = length(p) * 2.0;
  float a = atan(p.y, p.x);
  float w = sin(a * 4.0 + r * 10.0 - uTime * 2.0) * 0.5 + 0.5;
  float w2 = sin(a * 7.0 - r * 6.0 + uTime * 1.3) * 0.5 + 0.5;
  vec3 col = mix(uA, uB, w) * (0.6 + 0.8 * w2);
  float edge = smoothstep(1.0, 0.8, r);
  float core = smoothstep(0.0, 0.9, r);
  gl_FragColor = vec4(col * 1.6, edge * core * uAlpha);
}`

const GLOW_TEXT = new THREE.Color(2.4, 2.4, 2.8)

interface PortalProps {
  position: [number, number, number]
  radius: number
  colorA: string
  colorB: string
  alpha: number
  /** Entrance portal: opens (scales up) during the intro */
  entrance?: boolean
  motionOff: boolean
  title?: string
  subtitle?: string
}

export function Portal({
  position,
  radius,
  colorA,
  colorB,
  alpha,
  entrance,
  motionOff,
  title,
  subtitle,
}: PortalProps) {
  const group = useRef<THREE.Group>(null)
  const ring2 = useRef<THREE.Mesh>(null)
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uA: { value: new THREE.Color(colorA) },
      uB: { value: new THREE.Color(colorB) },
      uAlpha: { value: alpha },
    }),
    [colorA, colorB, alpha],
  )
  const ringColor = useMemo(() => new THREE.Color(colorB).multiplyScalar(2.6), [colorB])

  useFrame(({ clock }) => {
    if (!motionOff) {
      uniforms.uTime.value = clock.elapsedTime
      if (ring2.current) ring2.current.rotation.z = clock.elapsedTime * 0.25
    }
    if (entrance && group.current) {
      const open = motionOff ? 1 : THREE.MathUtils.smoothstep(nav.introT, 0, 0.3)
      group.current.scale.setScalar(Math.max(0.001, open))
    }
  })

  return (
    <group ref={group} position={position}>
      <mesh>
        <torusGeometry args={[radius, 0.12, 8, 72]} />
        <meshBasicMaterial color={ringColor} toneMapped={false} />
      </mesh>
      <mesh ref={ring2}>
        <torusGeometry args={[radius * 0.86, 0.04, 6, 72]} />
        <meshBasicMaterial color={ringColor} toneMapped={false} transparent opacity={0.7} />
      </mesh>
      <mesh>
        <planeGeometry args={[radius * 2, radius * 2]} />
        <shaderMaterial
          uniforms={uniforms}
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      {title && (
        <Text
          font={FONT_URL}
          position={[0, radius + 0.8, 0]}
          fontSize={0.5}
          color={GLOW_TEXT}
          anchorY="bottom"
        >
          {title}
        </Text>
      )}
      {subtitle && (
        <Text
          font={FONT_URL}
          position={[0, radius + 0.7, 0]}
          fontSize={0.25}
          maxWidth={7}
          textAlign="center"
          color="#c9cdea"
          anchorY="top"
        >
          {subtitle}
        </Text>
      )}
    </group>
  )
}
