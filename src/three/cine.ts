/*
 * Progress of the scripted moments (doors, staircase, vault, outro), shared between
 * the HTML overlays (which drive the clocks and the story text) and the 3D scenes
 * (which only read them every frame). Plain mutable object, no `three` import.
 */
export const cine = {
  /** entrance: doors opening 0 → 1 */
  doorsOpening: false,
  doorsT: 0,
  /** staircase 0 → 1 (driven by StairsUI) */
  stairsT: 0,
  /** vault door opening 0 → 1 */
  vaultOpening: false,
  vaultT: 0,
  /** final archive reveal 0 → 1 (driven by ArchiveUI): the fragments fly together, light fills the room */
  archiveT: 0,
  /** fragment the visitor is asked to reread (glows in the room) */
  archiveGlow: '' as string,
  /** outro countdown 0 → 1 (driven by OutroUI) */
  outroT: 0,
}

export function resetCine() {
  cine.doorsOpening = false
  cine.doorsT = 0
  cine.stairsT = 0
  cine.vaultOpening = false
  cine.vaultT = 0
  cine.archiveT = 0
  cine.archiveGlow = ''
  cine.outroT = 0
}

export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
