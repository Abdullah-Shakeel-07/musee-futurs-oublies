import { useEffect } from 'react'
import { MAX_MEMORY, useMuseumStore } from '../store/useMuseumStore'

const POLL_MS = 10_000

/**
 * Memories restored from a terminal (`curl -X POST …/restore`) live on the server
 * (/api/state). Pull them in so the website shows them too: a score only ever
 * goes up here, so local progress is never lost. Silent when the API is absent
 * (plain `npm run dev`).
 */
export function useTerminalSync() {
  useEffect(() => {
    let stopped = false
    const pull = async () => {
      try {
        const res = await fetch('/api/state', { cache: 'no-store' })
        if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) return
        const { memory } = (await res.json()) as { memory?: Record<string, number> }
        if (stopped || !memory) return
        useMuseumStore.setState((s) => {
          let changed = false
          const next = { ...s.memory }
          for (const [id, value] of Object.entries(memory)) {
            const local = s.memory[id]
            if (local !== undefined && value > local) {
              next[id] = Math.min(MAX_MEMORY, value)
              changed = true
            }
          }
          return changed ? { memory: next } : s
        })
      } catch {
        /* offline or no API: nothing to sync */
      }
    }
    void pull()
    const id = window.setInterval(pull, POLL_MS)
    return () => {
      stopped = true
      window.clearInterval(id)
    }
  }, [])
}
