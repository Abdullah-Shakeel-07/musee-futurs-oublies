import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { FRAME_Y } from './layout'
import { playChime } from './ambient'
import { burstApi } from './burst'
import { nav } from './nav'
import { useMuseumStore } from '../store/useMuseumStore'
import { ROOM_COLORS } from './layout'
import { mulberry32, softTexture } from './textures'

/** Slowly drifting motes of light along a stretch of the corridor. */
export function Dust({
  count,
  zFrom,
  zTo,
  color,
  size = 0.09,
  motionOff,
  width = 8.6,
  height = 5.6,
}: {
  count: number
  zFrom: number
  zTo: number
  color: string
  size?: number
  motionOff: boolean
  width?: number
  height?: number
}) {
  const ref = useRef<THREE.Points>(null)
  const { positions, speeds } = useMemo(() => {
    const r = mulberry32(Math.round(zFrom) + count)
    const p = new Float32Array(count * 3)
    const s = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      p[i * 3] = (r() - 0.5) * width
      p[i * 3 + 1] = r() * height
      p[i * 3 + 2] = zFrom + r() * (zTo - zFrom)
      s[i] = 0.08 + r() * 0.22
    }
    return { positions: p, speeds: s }
  }, [count, zFrom, zTo, width, height])
  const col = useMemo(() => new THREE.Color(color).multiplyScalar(2), [color])

  useFrame(({ clock }, rawDt) => {
    if (motionOff || !ref.current) return
    const dt = Math.min(rawDt, 0.05)
    const t = clock.elapsedTime
    for (let i = 0; i < count; i++) {
      let y = positions[i * 3 + 1] + speeds[i] * dt
      if (y > height + 0.2) y = 0
      positions[i * 3 + 1] = y
      positions[i * 3] += Math.sin(t * 0.4 + i) * 0.002
    }
    ref.current.geometry.attributes.position.needsUpdate = true
  })

  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={size}
        map={softTexture()}
        sizeAttenuation
        color={col}
        transparent
        opacity={0.75}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  )
}

const CAP = 720
const PER_BURST = 48

/** A burst of light when a memory is restored (single draw call, ring buffer). */
export function Bursts({ motionOff }: { motionOff: boolean }) {
  const ref = useRef<THREE.Points>(null)
  const data = useMemo(
    () => ({
      pos: new Float32Array(CAP * 3).fill(-999),
      col: new Float32Array(CAP * 3),
      base: new Float32Array(CAP * 3),
      vel: new Float32Array(CAP * 3),
      life: new Float32Array(CAP),
      head: 0,
    }),
    [],
  )

  useEffect(() => {
    const spawn = (x: number, y: number, z: number, hex: string, count = PER_BURST) => {
      const c = new THREE.Color(hex).multiplyScalar(2.4)
      for (let k = 0; k < count; k++) {
        const i = data.head
        data.head = (data.head + 1) % CAP
        const th = Math.random() * Math.PI * 2
        const ph = Math.acos(2 * Math.random() - 1)
        const sp = 1.2 + Math.random() * 3
        data.pos.set([x, y, z], i * 3)
        data.vel.set(
          [Math.sin(ph) * Math.cos(th) * sp, Math.sin(ph) * Math.sin(th) * sp, Math.cos(ph) * sp],
          i * 3,
        )
        data.base.set([c.r, c.g, c.b], i * 3)
        data.life[i] = 1
      }
    }
    burstApi.spawn = (x, y, z, hex, count) => {
      if (!motionOff) spawn(x, y, z, hex, count)
    }
    const unsubscribe = useMuseumStore.subscribe((s, prev) => {
      if (s.donated.length > prev.donated.length) {
        // a visitor donated a memory: its frame appears in a shower of light
        const added = s.donated.slice(prev.donated.length)
        window.setTimeout(() => {
          for (const ex of added) {
            const p = nav.placed.get(ex.id)
            if (!p) continue
            playChime()
            spawn(p.x - p.side * 0.7, FRAME_Y, p.z, ROOM_COLORS[ex.room], 140)
          }
        }, 350)
      }
      for (const [id, v] of Object.entries(s.memory)) {
        if (v <= (prev.memory[id] ?? v)) continue
        const p = nav.placed.get(id)
        if (!p) continue
        playChime()
        if (!motionOff) spawn(p.x - p.side * 0.7, FRAME_Y, p.z, ROOM_COLORS[p.exhibit.room])
      }
    })
    return () => {
      unsubscribe()
      burstApi.spawn = () => {}
    }
  }, [data, motionOff])

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const geo = ref.current?.geometry
    if (!geo) return
    let alive = false
    for (let i = 0; i < CAP; i++) {
      if (data.life[i] <= 0) continue
      alive = true
      data.life[i] -= dt / 1.4
      if (data.life[i] <= 0) {
        data.pos[i * 3 + 1] = -999
        continue
      }
      for (let a = 0; a < 3; a++) {
        data.pos[i * 3 + a] += data.vel[i * 3 + a] * dt
        data.vel[i * 3 + a] *= 0.96
        data.col[i * 3 + a] = data.base[i * 3 + a] * data.life[i]
      }
    }
    if (alive) {
      geo.attributes.position.needsUpdate = true
      geo.attributes.color.needsUpdate = true
    }
  })

  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data.pos, 3]} />
        <bufferAttribute attach="attributes-color" args={[data.col, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.2}
        map={softTexture()}
        sizeAttenuation
        vertexColors
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  )
}
