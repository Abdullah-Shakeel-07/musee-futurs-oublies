import { useEffect, useRef } from 'react'
import { useT } from '../i18n'
import { useMuseumStore } from '../store/useMuseumStore'
import { isModalOpen, useUiStore } from '../store/useUiStore'
import type { Placed } from './layout'
import { flyToExhibit, nav } from './nav'

const inField = (e: KeyboardEvent) =>
  e.target instanceof HTMLElement &&
  (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))

/**
 * Keyboard & screen-reader access to the frames: every exhibit is a real button,
 * in chronological order. Focusing one flies the camera to it; Enter opens it.
 * Left/Right arrows move to the previous/next exhibit.
 */
export function AccessibleList({ placed }: { placed: Placed[] }) {
  const t = useT()
  const lang = useMuseumStore((s) => s.language)
  const memory = useMuseumStore((s) => s.memory)
  const refs = useRef(new Map<string, HTMLButtonElement>())

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
      const u = useUiStore.getState()
      if (e.ctrlKey || e.metaKey || e.altKey || inField(e) || u.openId || u.tourActive || isModalOpen(u)) return
      if (!nav.introDone) return
      const dir = e.key === 'ArrowRight' ? 1 : -1
      const cur = useUiStore.getState().focusedId
      let idx = placed.findIndex((p) => p.exhibit.id === cur)
      if (idx < 0) {
        // nothing focused yet: nearest exhibit ahead of (→) or behind (←) the camera
        idx = dir === 1 ? placed.findIndex((p) => p.z <= nav.z + 0.5) : placed.findLastIndex((p) => p.z > nav.z)
        if (idx < 0) return
      } else {
        idx = Math.min(placed.length - 1, Math.max(0, idx + dir))
      }
      e.preventDefault()
      refs.current.get(placed[idx].exhibit.id)?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [placed])

  return (
    <ol aria-label={t.exhibitList}>
      {placed.map(({ exhibit }) => {
        const mem = exhibit.era === 'future' ? t.memoryAria(memory[exhibit.id] ?? 0) : ''
        return (
          <li key={exhibit.id}>
            <button
              type="button"
              ref={(el) => {
                if (el) refs.current.set(exhibit.id, el)
                else refs.current.delete(exhibit.id)
              }}
              aria-label={t.exhibitAria(
                exhibit.year,
                exhibit.title[lang],
                t.rooms[exhibit.room],
                exhibit.era === 'future' ? t.future : t.past,
                mem,
              )}
              onFocus={() => {
                if (!useUiStore.getState().tourActive) flyToExhibit(exhibit.id)
              }}
              onClick={() => {
                if (useUiStore.getState().tourActive) return
                flyToExhibit(exhibit.id)
                useUiStore.getState().setOpenId(exhibit.id)
              }}
              className="sr-only focus:not-sr-only focus:fixed focus:bottom-28 focus:left-1/2 focus:z-30 focus:max-w-[90vw] focus:-translate-x-1/2 focus:rounded-full focus:bg-white focus:px-5 focus:py-2.5 focus:text-center focus:font-semibold focus:text-night focus:shadow-xl"
            >
              {exhibit.icon} {exhibit.year} · {exhibit.title[lang]}
            </button>
          </li>
        )
      })}
    </ol>
  )
}
