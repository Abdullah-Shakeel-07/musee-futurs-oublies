import { useEffect } from 'react'
import { useMuseumStore } from '../store/useMuseumStore'

/** Counts the seconds the visitor actually spends in the museum (tab visible). */
export function useTimeSpent() {
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) useMuseumStore.getState().addTime(5)
    }, 5000)
    return () => window.clearInterval(id)
  }, [])
}
