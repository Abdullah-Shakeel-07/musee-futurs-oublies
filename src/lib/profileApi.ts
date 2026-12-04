/* Thin client for the profile endpoints (api/profiles, api/session, api/progress). */
import type { Lang } from '../types'

export type ProfileId = 'test' | 'final' | 'guest'
export interface ProfileInfo {
  id: ProfileId
  name: string
  label: Record<Lang, string>
}
export interface ServerProgress {
  profile: ProfileId
  guest?: boolean
  progress: Record<string, unknown> | null
  memory: Record<string, number>
  /** The terminal's /journal secret was read */
  journalRead?: boolean
}

/** null = the API is not there (plain `npm run dev`, offline): the app then works locally only. */
async function call<T>(path: string, init?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(path, { cache: 'no-store', credentials: 'same-origin', ...init })
    if (!(res.headers.get('content-type') ?? '').includes('json')) return null
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}

export const listProfiles = () => call<{ profiles: ProfileInfo[]; current: ProfileId | null }>('/api/profiles')
export const currentSession = () => call<{ profile: ProfileId | null }>('/api/session')
export const login = (profile: ProfileId) =>
  call<{ profile: ProfileId }>('/api/session', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ profile }),
  })
export const logout = () => call<{ profile: null }>('/api/session', { method: 'DELETE' })
export const loadProgress = () => call<ServerProgress>('/api/progress')

export function saveProgress(progress: unknown, reset: boolean, keepalive = false) {
  return call<{ ok: boolean; memory: Record<string, number> }>('/api/progress', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ progress, reset }),
    keepalive,
  })
}
