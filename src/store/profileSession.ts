import { create } from 'zustand'
import { currentSession, listProfiles, login, logout, type ProfileId, type ProfileInfo } from '../lib/profileApi'
import { flush, hydrate } from '../lib/progressSync'

/**
 * checking → picker (choose a profile) → ready.
 * offline = the API is unreachable (plain `npm run dev`): the museum works locally, no profiles.
 */
type Status = 'checking' | 'picker' | 'ready' | 'offline'

interface ProfileSession {
  status: Status
  profile: ProfileId | null
  profiles: ProfileInfo[]
  error: boolean
  init: () => Promise<void>
  pick: (id: ProfileId) => Promise<void>
  switchProfile: () => Promise<void>
}

export const useProfileSession = create<ProfileSession>((set, get) => ({
  status: 'checking',
  profile: null,
  profiles: [],
  error: false,
  init: async () => {
    const list = await listProfiles()
    if (!list) return set({ status: 'offline' })
    set({ profiles: list.profiles })
    const session = await currentSession()
    if (session?.profile && (await hydrate(session.profile))) return set({ status: 'ready', profile: session.profile })
    set({ status: 'picker' })
  },
  pick: async (id) => {
    set({ error: false })
    const ok = await login(id)
    if (!ok || !(await hydrate(id))) return set({ error: true })
    // A clean load: no leftover UI state (open panels, scene) from the previous profile.
    window.location.reload()
  },
  switchProfile: async () => {
    if (get().status !== 'ready') return
    await flush()
    await logout()
    window.location.reload()
  },
}))
