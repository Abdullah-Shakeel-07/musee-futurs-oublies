import { useLayoutEffect, useMemo, useRef } from 'react'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import { useT } from '../i18n'
import { CORRIDOR_END, CORRIDOR_START, END_YEAR, NOW_YEAR, START_YEAR, yearToZ } from './layout'
import { FONT_URL } from './font'

const PAST = new THREE.Color('#f5c26b')
const NOW = new THREE.Color('#ffffff')
const FUTURE = new THREE.Color('#9be7ff')
const VIOLET = new THREE.Color('#b69cff')

/** amber (past) → white (2026) → cyan/violet (future) */
function yearColor(year: number, out: THREE.Color) {
  if (year <= NOW_YEAR) return out.lerpColors(PAST, NOW, Math.max(0, (year - START_YEAR) / (NOW_YEAR - START_YEAR)))
  const t = (year - NOW_YEAR) / (END_YEAR - NOW_YEAR)
  return out.lerpColors(NOW, t < 0.5 ? FUTURE : VIOLET, t < 0.5 ? t * 2 : (t - 0.5) * 2)
}

const GLOW_TEXT = new THREE.Color(2.4, 2.1, 3)
const YEAR_LABELS = [2006, 2010, 2015, 2020, 2026, 2030, 2035, 2040, 2046]
const CENTER_Z = (CORRIDOR_START + CORRIDOR_END) / 2
const LENGTH = CORRIDOR_START - CORRIDOR_END

/** The glowing timeline on the floor. */
function TimelineLine() {
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.1, LENGTH, 1, 120)
    g.rotateX(-Math.PI / 2)
    const pos = g.attributes.position
    const colors = new Float32Array(pos.count * 3)
    const c = new THREE.Color()
    for (let i = 0; i < pos.count; i++) {
      yearColor(THREE.MathUtils.clamp(START_YEAR - (pos.getZ(i) + CENTER_Z) / 4.5, START_YEAR, END_YEAR), c)
      c.multiplyScalar(1.7) // > 1 so the bloom picks it up
      colors.set([c.r, c.g, c.b], i * 3)
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    return g
  }, [])
  useLayoutEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh geometry={geometry} position={[0, 0.02, CENTER_Z]}>
      <meshBasicMaterial vertexColors toneMapped={false} />
    </mesh>
  )
}

/** One tick per year on the floor (instanced). */
function YearTicks() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const years = useMemo(() => Array.from({ length: END_YEAR - START_YEAR + 1 }, (_, i) => START_YEAR + i), [])
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const m = new THREE.Matrix4()
    const c = new THREE.Color()
    years.forEach((y, i) => {
      const major = y % 5 === 0
      m.makeScale(major ? 1.6 : 0.8, 1, 1).setPosition(0, 0.025, yearToZ(y))
      mesh.setMatrixAt(i, m)
      mesh.setColorAt(i, yearColor(y, c).multiplyScalar(major ? 1.6 : 0.8))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [years])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, years.length]}>
      <boxGeometry args={[0.5, 0.01, 0.04]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  )
}

/** Gallery architecture: pillars and overhead light bars, instanced. */
function Architecture() {
  const pillars = useRef<THREE.InstancedMesh>(null)
  const bars = useRef<THREE.InstancedMesh>(null)
  const step = 9
  const count = Math.floor(LENGTH / step)
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    const c = new THREE.Color()
    for (let i = 0; i < count; i++) {
      const z = CORRIDOR_START - 2 - i * step
      m.makeTranslation(-4.55, 3, z)
      pillars.current?.setMatrixAt(i * 2, m)
      m.makeTranslation(4.55, 3, z)
      pillars.current?.setMatrixAt(i * 2 + 1, m)
      m.makeTranslation(0, 5.6, z - step / 2)
      bars.current?.setMatrixAt(i, m)
      bars.current?.setColorAt(i, yearColor(START_YEAR - (z - step / 2) / 4.5, c).multiplyScalar(1.5))
    }
    for (const mesh of [pillars.current, bars.current]) {
      if (!mesh) continue
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }, [count])
  return (
    <>
      <instancedMesh ref={pillars} args={[undefined, undefined, count * 2]}>
        <boxGeometry args={[0.5, 6, 0.5]} />
        <meshLambertMaterial color="#151833" />
      </instancedMesh>
      <instancedMesh ref={bars} args={[undefined, undefined, count]}>
        <boxGeometry args={[9.2, 0.06, 0.16]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </>
  )
}

export function Corridor() {
  const t = useT()
  return (
    <group>
      {/* floor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, CENTER_Z]}>
        <planeGeometry args={[9.4, LENGTH]} />
        <meshLambertMaterial color="#0b0e20" />
      </mesh>
      {/* walls */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 4.7, 3, CENTER_Z]} rotation-y={(-s * Math.PI) / 2}>
          <planeGeometry args={[LENGTH, 6]} />
          <meshLambertMaterial color="#0d1024" />
        </mesh>
      ))}
      {/* far wall */}
      <mesh position={[0, 3, CORRIDOR_END]}>
        <planeGeometry args={[9.4, 6]} />
        <meshLambertMaterial color="#0d1024" />
      </mesh>

      <TimelineLine />
      <YearTicks />
      <Architecture />

      {YEAR_LABELS.map((y) => (
        <Text
          key={y}
          font={FONT_URL}
          position={[0.62, 0.03, yearToZ(y) - 0.25]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={y === NOW_YEAR ? 0.42 : 0.3}
          color={y === NOW_YEAR ? '#ffffff' : '#c9cdea'}
          anchorX="left"
          anchorY="middle"
          fillOpacity={0.85}
        >
          {String(y)}
        </Text>
      ))}

      {/* the final line, glowing on the far wall */}
      <Text
        font={FONT_URL}
        position={[0, 3.2, CORRIDOR_END + 0.05]}
        fontSize={0.8}
        maxWidth={8}
        textAlign="center"
        color={GLOW_TEXT}
      >
        {t.finalLine}
      </Text>
    </group>
  )
}
