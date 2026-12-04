import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { enterScene } from '../../lib/scenes'
import type { Scene } from '../../types'
import { cine } from '../cine'
import { DioramaLights } from '../kit'
import { inHall } from '../../data/hall'
import { useUiStore } from '../../store/useUiStore'
import { nav } from '../nav'
import { ARCHIVE_DOOR, EYE, HALL_Z, HATCH, LOBBY_Y, SX, SZ, stairPoint } from './arrivalLayout'
import { STOP_BY_ID, WALK_LEN, lookBy, nearestStop, pointAt, resetWalk, walk, walkBy } from './promenade'
import { HallRoom } from './HallScene'
import { Exterior } from './EntranceScene'
import { setFov } from './helpers'
import { LobbyRoom } from './LobbyScene'
import { Stairwell } from './StairsScene'

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
const smooth = (x: number) => {
  const t = clamp01(x)
  return t * t * (3 - 2 * t)
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
// key-frame indices in buildKeys: the doorway, the first and last stair frames
const DOOR = 3
const STAIRS_FROM = 4
const STAIRS_TO = 13

interface Key {
  pos: THREE.Vector3
  look: THREE.Vector3
  fov: number
  /** seconds to travel to the next key */
  dur: number
}

/** The idle view of the museum from outside (a slow sway). */
function orbitPose(t: number, d: number, narrow: number, out: THREE.Vector3) {
  const a = 0.62 + Math.sin(t * 0.07) * 0.05
  return out.set(Math.sin(a) * 30 * d, 13 + narrow * 4, Math.cos(a) * 30 * d)
}
const lobbyPose = (d: number) => V(10.5 * d, LOBBY_Y + 9.5 * d, 14 * d)
const LOBBY_LOOK = V(0, LOBBY_Y + 1.6, -1.8)

/**
 * Critically damped spring (Unity's SmoothDamp): position AND velocity stay continuous even when
 * the target jumps, so the camera eases out of one move and into the next without a jolt.
 */
function damp(cur: number, target: number, vel: { v: number }, smoothTime: number, dt: number) {
  const omega = 2 / Math.max(0.0001, smoothTime)
  const x = omega * dt
  const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x)
  const change = cur - target
  const temp = (vel.v + omega * change) * dt
  vel.v = (vel.v - omega * temp) * e
  return target + (change + temp) * e
}

/**
 * The key frames of the whole arrival, street → doorway → down the spiral → lobby.
 * Indices DOOR / STAIRS_FROM / STAIRS_TO above must match.
 */
function buildKeys(start: THREE.Vector3, d: number, narrow: number): Key[] {
  const keys: Key[] = [
    { pos: start.clone(), look: V(0, 2.4, 0), fov: 30 + 22 * narrow, dur: 1.3 },
    { pos: V(7 * d, 6.5, 14 * d), look: V(0, 2.4, 0), fov: 33 + 10 * narrow, dur: 1.1 },
    { pos: V(0, 2.7, 6.4), look: V(0, 2.3, -1), fov: 38, dur: 1.0 },
    // the doorway fills the screen here (and it is dark): the outside is hidden at this key
    { pos: V(0, 2.2, 1.9), look: V(0, 2.1, -4), fov: 42, dur: 1.7 },
  ]
  for (let k = 0; k <= 9; k++) {
    const u = k / 9
    const f = stairPoint(u)
    const th = 0.8 + u * 0.9
    keys.push({
      pos: V(f.x + Math.sin(th) * 9.5 * d, f.y + 6.5 * d, f.z + Math.cos(th) * 9.5 * d),
      look: V(f.x, f.y - 0.8, f.z),
      fov: 36 + 12 * narrow,
      dur: 1.5,
    })
  }
  keys.push({ pos: V(10 * d, LOBBY_Y + 8.4 * d, 7.5 * d), look: V(-0.6, LOBBY_Y + 1.6, -2.2), fov: 33 + 14 * narrow, dur: 1.8 })
  keys.push({ pos: lobbyPose(d), look: LOBBY_LOOK.clone(), fov: 32 + 16 * narrow, dur: 1 })
  return keys
}

/**
 * Entrance → stairs → lobby as ONE connected place filmed by ONE continuous camera path.
 * The path is a smooth spline through key frames; its speed eases in once at the start and
 * out once at the end, and never brakes in between. Story steps (and the dialogue lines) are
 * simply positions along that path.
 */
export function ArrivalWorld({ scene, motionOff }: { scene: Scene; motionOff: boolean }) {
  const { camera, size, scene: world, gl } = useThree()
  const exterior = useRef<THREE.Group>(null)
  const lobby = useRef<THREE.Group>(null)
  const hall = useRef<THREE.Group>(null)
  const v = useMemo(
    () => ({
      pos: new THREE.Vector3(),
      look: new THREE.Vector3(),
      tPos: new THREE.Vector3(),
      tLook: new THREE.Vector3(),
      tmp: new THREE.Vector3(),
      hatch: new THREE.Vector3(HATCH[0], LOBBY_Y + HATCH[1], HATCH[2]),
      fov: 30,
      fogNear: 34,
      fogFar: 80,
      snapped: false,
      keys: null as Key[] | null,
      posCurve: null as THREE.CatmullRomCurve3 | null,
      lookCurve: null as THREE.CatmullRomCurve3 | null,
      keyAt: [] as number[],
      vp: [{ v: 0 }, { v: 0 }, { v: 0 }],
      vl: [{ v: 0 }, { v: 0 }, { v: 0 }],
      vf: { v: 0 },
      focus: new THREE.Vector3(),
      lastScene: '' as string,
    }),
    [],
  )

  /**
   * Warm a part of the world before it is first seen, so arriving there never stalls: compile its
   * shaders with exactly the visibility it will have (programs depend on which lights are visible),
   * then render it once off screen with a wide lens, which also uploads its geometry and textures.
   */
  const warm = useMemo(
    () => (show: [boolean, boolean, boolean], from: THREE.Vector3, to: THREE.Vector3) => {
      const groups = [exterior.current, lobby.current, hall.current]
      if (groups.some((g) => !g)) return
      const [e, l, h] = groups as THREE.Group[]
      const was = [e.visible, l.visible, h.visible]
      ;[e.visible, l.visible, h.visible] = show
      const cam = new THREE.PerspectiveCamera(110, 1.6, 0.1, 80)
      cam.position.copy(from)
      cam.lookAt(to)
      // drawn ON SCREEN (the on-screen shader variants differ from off-screen ones), into a single
      // pixel: the shaders get fully linked and the buffers / textures uploaded, and nobody sees it
      const prev = gl.getRenderTarget()
      const viewport = gl.getViewport(new THREE.Vector4())
      const scissor = gl.getScissor(new THREE.Vector4())
      const scissorTest = gl.getScissorTest()
      try {
        gl.setRenderTarget(null)
        gl.setScissorTest(true)
        gl.setScissor(0, 0, 1, 1)
        gl.setViewport(0, 0, 1, 1)
        gl.render(world, cam)
      } finally {
        gl.setViewport(viewport)
        gl.setScissor(scissor)
        gl.setScissorTest(scissorTest)
        gl.setRenderTarget(prev)
        ;[e.visible, l.visible, h.visible] = was
      }
    },
    [gl, world],
  )
  // at load (behind the loading screen): the stairwell + lobby, and the hall
  useEffect(() => {
    const id = window.setTimeout(() => {
      warm([false, true, false], V(SX + 6, LOBBY_Y + 9, SZ + 7), V(SX, LOBBY_Y + 3, SZ))
      warm([false, false, true], V(0, LOBBY_Y + 2.5, HALL_Z + 14), V(0, LOBBY_Y + 1.5, HALL_Z))
    }, 300)
    return () => window.clearTimeout(id)
  }, [warm])
  // ...and the hall again once in the lobby (its labels' glyphs are generated in the background meanwhile)
  useEffect(() => {
    if (scene !== 'lobby') return
    const id = window.setTimeout(() => warm([false, false, true], V(0, LOBBY_Y + 2.5, HALL_Z + 14), V(0, LOBBY_Y + 1.5, HALL_Z)), 400)
    return () => window.clearTimeout(id)
  }, [scene, warm])

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.1) // real time down to 10 fps: a slow device skips frames instead of playing in slow motion
    const time = motionOff ? 0 : clock.elapsedTime
    const narrow = clamp01((1.3 - size.width / size.height) / 0.8)
    const d = 1 + narrow * 0.7
    const j = cine.journey
    // a jump made under the veil (resume, restart…) places the camera directly; walks stay continuous
    if (scene !== v.lastScene) {
      if (v.lastScene && useUiStore.getState().veil) v.snapped = false
      if (scene === 'hall') resetWalk()
      v.lastScene = scene
    }
    let tFov = 32
    let smoothT = 1.1 // seconds the spring takes to settle on a new target
    let onPath = false

    if (j.active && !motionOff) {
      // ---- the journey: build the path once (from wherever the camera is when it starts)
      if (!v.keys) {
        v.keys = buildKeys(v.snapped ? v.pos : orbitPose(time, d, narrow, v.tmp), d, narrow)
        v.posCurve = new THREE.CatmullRomCurve3(v.keys.map((k) => k.pos), false, 'centripetal')
        v.lookCurve = new THREE.CatmullRomCurve3(v.keys.map((k) => k.look), false, 'centripetal')
        // where each key frame sits along the path, in distance
        const n = v.keys.length - 1
        v.posCurve.arcLengthDivisions = n * 40 // one resolution for every length / mapping call
        const lengths = v.posCurve.getLengths(n * 40)
        v.keyAt = v.keys.map((_, k) => lengths[k * 40])
        j.length = lengths[lengths.length - 1]
        j.door = v.keyAt[DOOR]
        j.stairsFrom = v.keyAt[STAIRS_FROM]
        j.stairsTo = v.keyAt[STAIRS_TO]
      }
      const keys = v.keys
      const at = v.keyAt
      // cruising speed (units / s) for each part of the path, blended smoothly between parts
      const cruise =
        j.s < at[2] ? 9 : j.s < j.door ? THREE.MathUtils.lerp(9, 4.5, smooth((j.s - at[2]) / (j.door - at[2]))) : j.s < j.stairsFrom ? 4.5 : j.s < j.stairsTo ? 2.7 : 4.2
      j.boostTarget = j.skipping ? 6 : 1 + (j.boostTarget - 1) * Math.exp(-dt * 0.9)
      j.boost += (j.boostTarget - j.boost) * (1 - Math.exp(-dt * 2.5))
      // brake naturally before the end (v² = 2·a·distance left), never faster than that
      const left = j.length - j.s
      const target = Math.min(cruise * j.boost, Math.sqrt(2 * 1.6 * Math.max(0, left)) + 0.05)
      // limited acceleration: the speed itself can only change gradually (no lurch, no jolt)
      const accel = j.skipping ? 9 : 3.5
      j.v += Math.max(-accel * dt, Math.min(accel * dt, target - j.v))
      j.s = Math.min(j.length, j.s + j.v * dt)

      const u = clamp01(j.s / j.length)
      const tt = clamp01(v.posCurve!.getUtoTmapping(u, u * j.length))
      v.posCurve!.getPoint(tt, v.pos)
      v.lookCurve!.getPoint(tt, v.look)
      const kf = tt * (keys.length - 1)
      const fi = Math.min(keys.length - 2, Math.floor(kf))
      v.fov = THREE.MathUtils.lerp(keys[fi].fov, keys[fi + 1].fov, smooth(kf - fi))
      v.snapped = true
      onPath = true

      // the doors open and the doorway darkens as we approach it
      cine.doorsT = clamp01(j.s / (at[2] * 0.9))
      cine.doorDark = smooth((j.s - at[1]) / ((j.door - at[1]) * 0.6))
      // story steps are just positions along the path
      if (scene === 'entrance' && j.s >= j.door) enterScene('stairs')
      if (scene === 'stairs' && j.s >= j.stairsTo + 1.5) enterScene('lobby')
      if (left < 0.01) {
        j.active = false
        j.done = true
        v.keys = null
      }
    } else if (scene === 'entrance') {
      orbitPose(time, d, narrow, v.tPos)
      v.tLook.set(0, 2.4, 0)
      tFov = 30 + 22 * narrow
      smoothT = 0.6
    } else if (scene === 'stairs') {
      // reduced motion / no journey: a still view of the stairwell
      stairPoint(0.5, v.tmp)
      v.tPos.set(v.tmp.x + 8 * d, v.tmp.y + 6.5 * d, v.tmp.z + 6 * d)
      v.tLook.set(v.tmp.x, v.tmp.y - 0.8, v.tmp.z)
      tFov = 36 + 12 * narrow
    } else if (scene === 'lobby') {
      // the lobby; opening the hatch walks us through it, into the hall
      v.tPos.copy(lobbyPose(d)).x += Math.sin(time * 0.08) * 0.3
      v.tLook.copy(LOBBY_LOOK)
      tFov = 32 + 16 * narrow
      smoothT = 1.2
      if (cine.vaultOpening) {
        const a = smooth((cine.vaultT - 0.2) / 0.45) // to the front of the hatch
        const b = smooth((cine.vaultT - 0.6) / 0.35) // and through it
        v.tPos.lerp(v.tmp.copy(v.hatch).setZ(v.hatch.z + 2.6), a).lerp(v.tmp.copy(v.hatch).setZ(v.hatch.z - 2), b)
        v.tLook.lerp(v.tmp.copy(v.hatch).setZ(v.hatch.z - 6), a)
        tFov += 12 * a
        smoothT = 0.55
        // the dark opening fills the screen: from here on we are in the hall
        if (v.pos.z < v.hatch.z + 0.7) enterScene('hall')
      }
    } else {
      // the hall: walking the promenade (scroll / swipe / keys), looking around (drag)
      const ui = useUiStore.getState()
      const id = ui.openId && inHall(ui.openId) ? ui.openId : ui.focusedId && inHall(ui.focusedId) ? ui.focusedId : null
      const stationId = ui.panel ?? nav.stationId
      const focus = id ? STOP_BY_ID[id] : stationId ? STOP_BY_ID[stationId] : undefined
      const k = walk.keys
      if (k.fwd || k.back) walkBy(((k.fwd ? 1 : 0) - (k.back ? 1 : 0)) * 4.5 * dt)
      if (k.left || k.right) lookBy(((k.left ? 1 : 0) - (k.right ? 1 : 0)) * 1.8 * dt)
      walk.idle += dt
      if (cine.archiveOpening) walk.target = WALK_LEN
      else if (focus) walk.target = focus.s
      else if (walk.idle > 0.45) {
        // after a pause, settle on the nearest thing on display (the walk "slows at each exhibit")
        const n = nearestStop(walk.target)
        if (n && Math.abs(n.s - walk.target) < 1.8) walk.target += (n.s - walk.target) * (motionOff ? 1 : 1 - Math.exp(-dt * 3))
      }
      walk.s = motionOff ? walk.target : damp(walk.s, walk.target, walk.vs, 0.5, dt)
      // walking on (or opening something) gently forgets where you were looking
      if (focus || (walk.idle < 0.6 && Math.abs(walk.target - walk.s) > 0.3)) walk.yaw *= Math.exp(-dt * 2.2)

      pointAt(walk.s, v.tPos)
      const deck = v.tPos.y
      pointAt(Math.min(WALK_LEN, walk.s + 3), v.tLook)
      if (v.tLook.distanceTo(v.tPos) < 2) v.tLook.set(v.tPos.x, 0, v.tPos.z - 3)
      v.tLook.y = deck + EYE - 0.4
      // the nearest exhibit draws the eye as you pass it
      const near = focus ?? nearestStop(walk.s)
      const w = focus ? 1 : near ? smooth(1 - Math.abs(near.s - walk.s) / 2.4) * 0.75 : 0
      if (near && w > 0) v.tLook.lerp(v.tmp.set(near.x, near.y, near.z), w)
      v.tPos.y = deck + EYE
      if (id && ui.openId) {
        // lean in, and keep the exhibit clear of the card (right side on wide screens, bottom on narrow)
        const p = STOP_BY_ID[id]
        v.tmp.set(p.x - v.tPos.x, 0, p.z - v.tPos.z)
        const dist = v.tmp.length()
        v.tPos.addScaledVector(v.tmp.normalize(), Math.min(0.6, dist - 2.4))
        v.tPos.y -= 0.35
        v.tLook.set(p.x - v.tmp.z * 0.75 * (1 - narrow), p.y - 0.15 - narrow * 0.7, p.z + v.tmp.x * 0.75 * (1 - narrow))
      }
      if (walk.yaw) {
        // look around: turn the view about the camera
        const dx = v.tLook.x - v.tPos.x
        const dz = v.tLook.z - v.tPos.z
        const c = Math.cos(walk.yaw)
        const sn = Math.sin(walk.yaw)
        v.tLook.x = v.tPos.x + dx * c + dz * sn
        v.tLook.z = v.tPos.z - dx * sn + dz * c
      }
      v.tPos.y += LOBBY_Y
      v.tPos.z += HALL_Z
      v.tLook.y += LOBBY_Y
      v.tLook.z += HALL_Z
      tFov = 56 + 12 * narrow
      smoothT = 0.32
      if (cine.archiveOpening) {
        const a = smooth(cine.archiveT / 0.8)
        v.focus.set(ARCHIVE_DOOR.x, LOBBY_Y + 2.3, HALL_Z + ARCHIVE_DOOR.z)
        v.tPos.lerp(v.tmp.set(v.focus.x, v.focus.y + 0.1, v.focus.z + 0.6), a)
        v.tLook.lerp(v.tmp.set(v.focus.x, v.focus.y, v.focus.z - 6), a)
        tFov += 8 * a
        smoothT = 0.6
      }
    }

    if (!onPath) {
      if (!v.snapped) {
        v.pos.copy(v.tPos)
        v.look.copy(v.tLook)
        v.fov = tFov
        v.snapped = true
        for (const c of [...v.vp, ...v.vl, v.vf]) c.v = 0
      }
      if (motionOff) {
        v.pos.copy(v.tPos)
        v.look.copy(v.tLook)
        v.fov = tFov
      } else {
        v.pos.set(damp(v.pos.x, v.tPos.x, v.vp[0], smoothT, dt), damp(v.pos.y, v.tPos.y, v.vp[1], smoothT, dt), damp(v.pos.z, v.tPos.z, v.vp[2], smoothT, dt))
        v.look.set(damp(v.look.x, v.tLook.x, v.vl[0], smoothT, dt), damp(v.look.y, v.tLook.y, v.vl[1], smoothT, dt), damp(v.look.z, v.tLook.z, v.vl[2], smoothT, dt))
        v.fov = damp(v.fov, tFov, v.vf, smoothT, dt)
      }
    } else {
      // on the path the spring just keeps up (so leaving the path is seamless)
      for (const c of [...v.vp, ...v.vl]) c.v = 0
    }
    camera.position.copy(v.pos)
    camera.lookAt(v.look)
    // dev only: lets the smoothness test read the camera every frame
    if (import.meta.env.DEV) (window as unknown as { __arrival?: object }).__arrival = { x: v.pos.x, y: v.pos.y, z: v.pos.z, lx: v.look.x, ly: v.look.y, lz: v.look.z, t: j.s, scene, v: j.v, ws: walk.s, wt: walk.target, calls: gl.info.render.calls, tris: gl.info.render.triangles, dpr: gl.getPixelRatio(), now: performance.now() }
    setFov(camera, v.fov)

    // fog: wide outside, closer in the stairwell, medium in the lobby (always eased)
    const inside = scene !== 'entrance'
    const deep = scene === 'stairs' || (j.active && j.s < j.stairsTo)
    const fogNear = !inside ? 34 : deep ? 18 : scene === 'hall' ? 14 : 26
    const fogFar = !inside ? 80 : deep ? 50 : scene === 'hall' ? 46 : 62
    const fog = world.fog as THREE.Fog | null
    if (fog) {
      const kf = motionOff ? 1 : 1 - Math.exp(-dt * 1.2)
      v.fogNear += (fogNear - v.fogNear) * kf
      v.fogFar += (fogFar - v.fogFar) * kf
      fog.near = v.fogNear
      fog.far = v.fogFar
    }
    if (exterior.current) exterior.current.visible = scene === 'entrance'
    // the lobby and the hall never show at the same time (the swap happens inside the dark hatch)
    if (lobby.current) lobby.current.visible = scene !== 'hall'
    if (hall.current) hall.current.visible = scene === 'hall'
  })

  return (
    <>
      <DioramaLights fogNear={34} fogFar={80} />
      <group ref={exterior}>
        <Exterior motionOff={motionOff} />
      </group>
      <group ref={lobby}>
        <Stairwell motionOff={motionOff} />
        <LobbyRoom motionOff={motionOff} active={scene === 'lobby'} />
      </group>
      <group ref={hall} visible={scene === 'hall'}>
        <HallRoom motionOff={motionOff} active={scene === 'hall'} />
      </group>
    </>
  )
}
