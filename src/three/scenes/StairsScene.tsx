import { useLayoutEffect, useMemo, useRef } from 'react'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import { FONT_URL } from '../font'
import { Blink, Block } from '../kit'
import { PAL, bevel, lamp, matte, metal } from '../palette'
import { ConduitBox, Extinguisher, Poster, SecurityCamera, VentFan } from '../props'
import { DIRS, LOBBY_Y, N, RUN, SW, SX, SZ, TOP, U0, pathAt, stepY } from './arrivalLayout'

/*
 * One connected world: the museum door (ground level) → a square spiral stairwell inside the
 * floating chunk → the lobby, whose floor is at LOBBY_Y. All coordinates here are world coordinates.
 */
/** The stairwell, its pillar, its walls (shared with the lobby) and everything hung on them. */
export function Stairwell({ motionOff }: { motionOff: boolean }) {
  const steps = useRef<THREE.InstancedMesh>(null)
  const under = useRef<THREE.InstancedMesh>(null)
  const nosing = useRef<THREE.InstancedMesh>(null)
  const posts = useRef<THREE.InstancedMesh>(null)
  const rails = useRef<THREE.InstancedMesh>(null)

  // posts along the open (front / right) edges, every 2 steps
  const postAt = useMemo(() => {
    const list: THREE.Vector3[] = []
    for (let i = 0; i < N; i += 2) {
      const [x, z, k] = pathAt(U0 + i * RUN + RUN / 2)
      if (k !== 0 && k !== 3) continue
      const off = SW / 2 - 0.08
      list.push(new THREE.Vector3(k === 3 ? x + off : x, stepY(i) + 0.55, k === 0 ? z + off : z))
    }
    return list
  }, [])

  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    const c = new THREE.Color()
    for (let i = 0; i < N; i++) {
      const [x, z, k] = pathAt(U0 + i * RUN + RUN / 2)
      const y = stepY(i)
      o.position.set(x, y - 0.09, z)
      o.rotation.set(0, k % 2 ? Math.PI / 2 : 0, 0)
      o.updateMatrix()
      steps.current?.setMatrixAt(i, o.matrix)
      steps.current?.setColorAt(i, c.set(i % 2 ? PAL.concreteLight : '#5d4888'))
      o.position.set(x, y - 0.65, z)
      o.updateMatrix()
      under.current?.setMatrixAt(i, o.matrix)
      // nosing on the leading edge
      const [dx, dz] = DIRS[k]
      o.position.set(x + dx * (RUN / 2 - 0.05), y + 0.005, z + dz * (RUN / 2 - 0.05))
      o.updateMatrix()
      nosing.current?.setMatrixAt(i, o.matrix)
    }
    postAt.forEach((p, j) => {
      o.position.copy(p)
      o.rotation.set(0, 0, 0)
      o.updateMatrix()
      posts.current?.setMatrixAt(j, o.matrix)
      // a rail to the next post if it is on the same run
      const q = postAt[j + 1]
      if (q && p.distanceTo(q) < 1.6) {
        const a = p.clone().setY(p.y + 0.5)
        const b = q.clone().setY(q.y + 0.5)
        o.position.copy(a).add(b).multiplyScalar(0.5)
        o.lookAt(b)
        o.scale.set(1, 1, a.distanceTo(b))
      } else {
        o.scale.set(0, 0, 0)
      }
      o.updateMatrix()
      rails.current?.setMatrixAt(j, o.matrix)
      o.scale.set(1, 1, 1)
    })
    for (const mesh of [steps.current, under.current, nosing.current, posts.current, rails.current]) {
      if (!mesh) continue
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }, [postAt])

  const height = TOP - LOBBY_Y
  const wallTop = -0.2 // the shaft walls stop below ground, so they never show outside
  const wallBase = LOBBY_Y + 6.48 // ...and start where the lobby's own walls end
  const wallH = wallTop - wallBase
  return (
    <>
      <instancedMesh ref={steps} args={[bevel(RUN, 0.18, SW, 0.03), matte('#ffffff'), N]} />
      <instancedMesh ref={under} args={[bevel(RUN - 0.02, 0.95, SW - 0.08, 0.02), matte(PAL.wallDark), N]} />
      <instancedMesh ref={nosing} args={[undefined, undefined, N]} material={matte(PAL.amber)}>
        <boxGeometry args={[0.07, 0.015, SW - 0.25]} />
      </instancedMesh>
      <instancedMesh ref={posts} args={[bevel(0.07, 1.1, 0.07, 0.02), metal(PAL.metalLight), postAt.length]} />
      <instancedMesh ref={rails} args={[undefined, undefined, postAt.length]} material={metal(PAL.metalLight)}>
        <boxGeometry args={[0.06, 0.06, 1]} />
      </instancedMesh>

      {/* the central pillar */}
      <Block size={[1.75, height + 0.3, 1.75]} color={PAL.concrete} position={[SX, LOBBY_Y + (height + 0.3) / 2, SZ]} r={0.08} />
      {/* the shaft walls: the lobby's back and left walls, carried up to the ground */}
      <Block size={[5.4, wallH, 0.5]} color={PAL.wall} position={[SX + 0.05, wallBase + wallH / 2, -6.05]} r={0.08} />
      <Block size={[0.5, wallH, 5.4]} color="#3f2b63" position={[-7.05, wallBase + wallH / 2, SZ + 0.05]} r={0.08} />

      {/* the landing just inside the door */}
      <Block size={[4.6, 0.4, 2.2]} color={PAL.concreteLight} position={[-1.1, TOP - 0.2, -1.5]} r={0.05} />

      {/* year plates down the pillar (front face), 2026 at the top, 2046 at the bottom */}
      {[2026, 2031, 2036, 2041, 2046].map((year, k) => (
        <group key={year} position={[SX, TOP - 0.9 - k * ((height - 2) / 4), SZ + 0.9]}>
          <Block size={[1.1, 0.42, 0.06]} color={PAL.lavender} r={0.04} />
          <Text font={FONT_URL} position={[0, 0, 0.05]} fontSize={0.24} color={PAL.night} anchorY="middle">
            {String(year)}
          </Text>
        </group>
      ))}

      {/* lamps on the shaft walls; a few of them flicker */}
      {Array.from({ length: 6 }, (_, k) => {
        const y = TOP - 1.4 - k * 2.4
        const onBack = k % 2 === 0
        const p: [number, number, number] = onBack ? [SX + (k % 4 === 0 ? -1 : 1), y, -5.78] : [-6.78, y, SZ + (k % 4 === 1 ? 1 : -1)]
        return (
          <group key={k} position={p} rotation={[0, onBack ? 0 : Math.PI / 2, 0]}>
            <Block size={[0.5, 0.22, 0.2]} color={PAL.metal} r={0.04} metallic />
            {k % 3 === 1 ? (
              <Blink position={[0, -0.14, 0.08]} color={PAL.amber} size={0.32} period={3.4 + k} duty={0.88} motionOff={motionOff} />
            ) : (
              <mesh position={[0, -0.14, 0.08]} material={lamp(PAL.amber)}>
                <boxGeometry args={[0.36, 0.06, 0.12]} />
              </mesh>
            )}
          </group>
        )
      })}
      <pointLight position={[SX + 1.5, TOP - 3, SZ + 1.5]} color={PAL.amber} intensity={14} distance={10} decay={2} />
      <pointLight position={[SX + 1.5, TOP - 9, SZ + 1.5]} color={PAL.cyan} intensity={10} distance={10} decay={2} />

      {/* the walls are lived-in */}
      <Poster position={[SX - 0.4, TOP - 3.4, -5.77]} color={PAL.trim} w={0.8} h={1} />
      <Poster position={[-6.77, TOP - 6.2, SZ - 0.6]} rotation={[0, Math.PI / 2, 0]} color={PAL.lavender} w={0.8} h={1} />
      <ConduitBox position={[SX + 1.4, TOP - 5.6, -5.75]} motionOff={motionOff} />
      <ConduitBox position={[-6.75, TOP - 8.9, SZ + 1.2]} rotation={[0, Math.PI / 2, 0]} motionOff={motionOff} />
      <Extinguisher position={[SX - 1.6, TOP - 2.1, -5.7]} />
      <VentFan position={[-6.75, TOP - 2.6, SZ - 1]} rotation={[0, Math.PI / 2, 0]} motionOff={motionOff} />
      <SecurityCamera position={[-6.7, TOP - 1.2, -5.7]} rotation={[0, 0.8, 0]} motionOff={motionOff} />
    </>
  )
}
