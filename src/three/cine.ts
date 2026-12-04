/*
 * Progress of the scripted moments (doors, staircase, vault, outro), shared between
 * the HTML overlays (which drive the clocks and the story text) and the 3D scenes
 * (which only read them every frame). Plain mutable object, no `three` import.
 */
export const cine = {
  /** entrance: doors opening 0 → 1 */
  doorsOpening: false,
  doorsT: 0,
  /** 0 → 1 as the camera nears the doorway (the doorway darkens): set by ArrivalWorld */
  doorDark: 0,
  /** staircase 0 → 1 (driven by StairsUI) */
  stairsT: 0,
  /** vault door opening 0 → 1 */
  vaultOpening: false,
  vaultT: 0,
  /** the archive door at the back of the hall opening 0 → 1 */
  archiveOpening: false,
  archiveT: 0,
  /** outro countdown 0 → 1 (driven by OutroUI) */
  outroT: 0,
  /**
   * The arrival journey: one continuous camera path from the street to the lobby.
   * `s` is the distance travelled along the path (world units) and `v` the current speed;
   * ArrivalWorld advances them and fills in where the doorway / stairs / end are along the path.
   * `boostTarget` > 1 speeds it up smoothly (click = a little, skip = a lot).
   */
  journey: {
    active: false,
    done: false,
    s: 0,
    v: 0,
    boost: 1,
    boostTarget: 1,
    skipping: false,
    door: 1,
    stairsFrom: 1,
    stairsTo: 1,
    length: 1,
  },
}

export function startJourney() {
  Object.assign(cine.journey, { active: true, done: false, s: 0, v: 0, boost: 1, boostTarget: 1, skipping: false })
  cine.doorsOpening = true
}

/** A nudge forward (click / scroll during the descent). */
export function hurryJourney() {
  if (cine.journey.active && !cine.journey.skipping) cine.journey.boostTarget = Math.min(3.5, cine.journey.boostTarget + 1.3)
}

/** Fast-forward to the end, still smoothly. */
export function skipJourney() {
  if (!cine.journey.active) return
  cine.journey.skipping = true
  cine.journey.boostTarget = 6
}

export function resetCine() {
  cine.doorsOpening = false
  cine.doorsT = 0
  cine.doorDark = 0
  cine.stairsT = 0
  cine.vaultOpening = false
  cine.vaultT = 0
  cine.archiveOpening = false
  cine.archiveT = 0
  cine.outroT = 0
  Object.assign(cine.journey, { active: false, done: false, s: 0, v: 0, boost: 1, boostTarget: 1, skipping: false })
}

export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
