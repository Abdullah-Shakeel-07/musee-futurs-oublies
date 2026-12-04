/*
 * The museum's shared memory (website + terminal), read from GET /api/state.
 * A memory restored with curl shows up here without reloading: refreshed every 15 s and when
 * the page regains focus. If the API is unreachable the data is hidden (ok = false).
 */
import { useEffect } from 'react'
import { create } from 'zustand'

interface SharedState {
  ok: boolean
  guest: boolean
  memory: Record<string, number>
  average: number
  restores: number
}

const useStore = create<SharedState>()(() => ({ ok: false, guest: false, memory: {}, average: 0, restores: 0 }))

const REFRESH_MS = 15_000
let users = 0
let timer: number | undefined

async function refresh() {
  try {
    const res = await fetch('/api/state', { cache: 'no-store' })
    if (!res.ok) throw new Error(String(res.status))
    const d = (await res.json()) as Partial<SharedState> & { profile?: string }
    if (!d.memory || typeof d.memory !== 'object' || typeof d.average !== 'number') throw new Error('bad payload')
    useStore.setState({ ok: true, guest: d.profile === 'guest', memory: d.memory, average: d.average, restores: Number(d.restores) || 0 })
  } catch {
    useStore.setState({ ok: false })
  }
}

/** Re-reads the shared memory right now (after a restore made in the in-site terminal). */
export const refreshSharedMemory = (): Promise<void> => refresh()

const onVisible = () => document.visibilityState === 'visible' && void refresh()

function start() {
  void refresh()
  timer = window.setInterval(refresh, REFRESH_MS)
  window.addEventListener('focus', onVisible)
  document.addEventListener('visibilitychange', onVisible)
}

function stop() {
  window.clearInterval(timer)
  window.removeEventListener('focus', onVisible)
  document.removeEventListener('visibilitychange', onVisible)
}

/** Subscribes to the shared memory (one polling loop for the whole page, however many users). */
export function useSharedMemory(): SharedState & { show: boolean } {
  useEffect(() => {
    if (users++ === 0) start()
    return () => {
      if (--users === 0) stop()
    }
  }, [])
  const s = useStore()
  return { ...s, show: s.ok && !s.guest }
}
