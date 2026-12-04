/*
 * Validation and merging of the website progress sent by the browser.
 * Only whitelisted keys, strict types and size limits: nothing else is stored.
 */
export interface Progress {
  language?: 'fr' | 'en'
  readableMode?: boolean
  reducedMotion?: boolean
  chips?: number
  timeSpent?: number
  onboarded?: boolean
  celebrated?: boolean
  scene?: string
  stage?: string
  vaultUnlocked?: boolean
  introSeen?: boolean
  outroSeen?: boolean
  fragmentsFound?: string[]
  currentActivity?: string | null
  currentPuzzleId?: string
  hintsUsed?: Record<string, number>
  lastDiscoveryId?: string
  playerName?: string
  echoGreeted?: boolean
  echoSilent?: boolean
  visited?: Record<string, boolean>
  restoredIds?: Record<string, boolean>
  donated?: unknown[]
}

const SCENES = ['entrance', 'stairs', 'lobby', 'hall', 'archive', 'outro']
const STAGES = ['awakening', 'exploration', 'archive', 'outro']
const ACTIVITIES = ['vault', 'gallery', 'wall', 'salon', 'terminal', 'archive']
const ROOMS = ['health', 'space', 'planet', 'digital', 'society']
const BOOLS = [
  'readableMode', 'reducedMotion', 'onboarded', 'celebrated', 'vaultUnlocked',
  'introSeen', 'outroSeen', 'echoGreeted', 'echoSilent',
] as const

const str = (v: unknown, max: number): string | undefined =>
  typeof v === 'string' && v.length <= max ? v : undefined
const num = (v: unknown, max: number): number | undefined =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max ? v : undefined
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

function flags(v: unknown, max = 200): Record<string, boolean> | undefined {
  if (!isObj(v)) return undefined
  const out: Record<string, boolean> = {}
  for (const [k, val] of Object.entries(v).slice(0, max)) if (k.length <= 80 && val === true) out[k] = true
  return out
}

function donation(v: unknown): unknown | null {
  if (!isObj(v) || !isObj(v.title) || !isObj(v.text)) return null
  const loc = (o: Record<string, unknown>, n: number) => ({ fr: str(o.fr, n) ?? '', en: str(o.en, n) ?? '' })
  const room = ROOMS.includes(v.room as string) ? v.room : null
  const id = str(v.id, 80)
  const year = num(v.year, 2100)
  if (!room || !id || !year) return null
  return {
    id, year, room, era: v.era === 'past' ? 'past' : 'future', icon: str(v.icon, 8) ?? '✨',
    title: loc(v.title, 120), text: loc(v.text, 1200), donated: true, author: str(v.author, 60),
  }
}

/** Sanitises a browser payload. Returns null if it is not an object. */
export function sanitize(input: unknown): { progress: Progress; memory: Record<string, number> } | null {
  if (!isObj(input)) return null
  const p: Progress = {}
  if (input.language === 'fr' || input.language === 'en') p.language = input.language
  for (const k of BOOLS) if (typeof input[k] === 'boolean') p[k] = input[k] as boolean
  const chips = num(input.chips, 1_000_000)
  if (chips !== undefined) p.chips = chips
  const timeSpent = num(input.timeSpent, 10_000_000)
  if (timeSpent !== undefined) p.timeSpent = timeSpent
  if (SCENES.includes(input.scene as string)) p.scene = input.scene as string
  if (STAGES.includes(input.stage as string)) p.stage = input.stage as string
  if (input.currentActivity === null) p.currentActivity = null
  else if (ACTIVITIES.includes(input.currentActivity as string)) p.currentActivity = input.currentActivity as string
  p.currentPuzzleId = str(input.currentPuzzleId, 60)
  p.lastDiscoveryId = str(input.lastDiscoveryId, 60)
  p.playerName = str(input.playerName, 24)
  if (Array.isArray(input.fragmentsFound))
    p.fragmentsFound = input.fragmentsFound.filter((x): x is string => !!str(x, 60)).slice(0, 50)
  if (isObj(input.hintsUsed)) {
    p.hintsUsed = {}
    for (const [k, v] of Object.entries(input.hintsUsed).slice(0, 50)) {
      const n = num(v, 20)
      if (k.length <= 60 && n !== undefined) p.hintsUsed[k] = n
    }
  }
  p.visited = flags(input.visited)
  p.restoredIds = flags(input.restoredIds)
  if (Array.isArray(input.donated)) p.donated = input.donated.slice(0, 20).map(donation).filter(Boolean)
  const memory: Record<string, number> = {}
  if (isObj(input.memory))
    for (const [k, v] of Object.entries(input.memory).slice(0, 200)) {
      const n = num(v, 100)
      if (k.length <= 80 && n !== undefined) memory[k] = n
    }
  return { progress: p, memory }
}

const union = (a: string[] = [], b: string[] = []) => [...new Set([...a, ...b])]
const merge = <T extends Record<string, unknown>>(a: T | undefined, b: T | undefined): T => ({ ...(a ?? {}), ...(b ?? {}) }) as T

/** Browser wins for "current" values; progress that only grows (fragments, visits, flags) is never lost. */
export function mergeProgress(server: Progress | null, client: Progress, reset: boolean): Progress {
  if (!server || reset) return client
  // keys the browser did not send (undefined) must not erase what is saved
  const sent = Object.fromEntries(Object.entries(client).filter(([, v]) => v !== undefined)) as Progress
  const out: Progress = { ...server, ...sent }
  out.fragmentsFound = union(server.fragmentsFound, client.fragmentsFound)
  out.visited = merge(server.visited, client.visited)
  out.restoredIds = merge(server.restoredIds, client.restoredIds)
  const hints = { ...(server.hintsUsed ?? {}) }
  for (const [k, v] of Object.entries(client.hintsUsed ?? {})) hints[k] = Math.max(hints[k] ?? 0, v)
  out.hintsUsed = hints
  for (const k of ['introSeen', 'outroSeen', 'vaultUnlocked', 'celebrated', 'onboarded'] as const)
    out[k] = Boolean(server[k] || client[k])
  return out
}
