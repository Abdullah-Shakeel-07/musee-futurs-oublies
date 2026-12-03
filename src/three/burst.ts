/** Lets other code (portal, donations) fire a burst without owning the particles. */
export const burstApi = {
  spawn: (_x: number, _y: number, _z: number, _hex: string, _count?: number) => {},
}
