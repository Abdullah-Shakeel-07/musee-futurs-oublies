import { useEffect, useRef } from 'react'
import { EXHIBITS } from '../data/exhibits'
import { ExhibitCard } from '../components/ExhibitCard'
import { useT } from '../i18n'
import { useMuseumStore } from '../store/useMuseumStore'
import { isModalOpen, useUiStore } from '../store/useUiStore'
import { inField } from '../lib/keys'
import { clearFocus, flyToExhibit } from './nav'

/** The same ExhibitCard as the 2D view (Read, Listen, Quiz, "Born from"), over the 3D scene. */
export function ExhibitOverlay() {
  const t = useT()
  const lang = useMuseumStore((s) => s.language)
  const donated = useMuseumStore((s) => s.donated)
  const openId = useUiStore((s) => s.openId)
  const touring = useUiStore((s) => s.tourActive)
  const isOpen = openId !== null
  const exhibit = openId ? [...EXHIBITS, ...donated].find((e) => e.id === openId) : undefined

  const dialog = useRef<HTMLDivElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!isOpen) return
    const previous = document.activeElement as HTMLElement | null
    closeBtn.current?.focus()
    return () => {
      previous?.focus?.()
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (isModalOpen(useUiStore.getState())) return
      if (e.key === 'Escape') {
        e.preventDefault()
        close()
      } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.ctrlKey && !e.metaKey && !e.altKey && !inField(e)) {
        const all = [...EXHIBITS, ...useMuseumStore.getState().donated].sort((a, b) => a.year - b.year || a.id.localeCompare(b.id))
        const at = all.findIndex((x) => x.id === useUiStore.getState().openId)
        const target = all[at + (e.key === 'ArrowLeft' ? -1 : 1)]?.id
        if (at >= 0 && target) {
          e.preventDefault()
          flyToExhibit(target)
          useUiStore.getState().setOpenId(target)
        }
      } else if (e.key === 'Tab' && dialog.current) {
        // keep Tab inside the dialog
        const items = dialog.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        )
        if (!items.length) return
        const first = items[0]
        const last = items[items.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen])

  if (!exhibit) return null

  // previous / next in year order (independent of the room filter)
  const ordered = [...EXHIBITS, ...donated].sort((a, b) => a.year - b.year || a.id.localeCompare(b.id))
  const idx = ordered.findIndex((e) => e.id === exhibit.id)
  const prev = idx > 0 ? ordered[idx - 1] : undefined
  const next = idx < ordered.length - 1 ? ordered[idx + 1] : undefined
  const go = (id: string) => {
    flyToExhibit(id)
    useUiStore.getState().setOpenId(id)
  }
  const navBtn =
    'rounded-full border border-white/30 px-4 py-1.5 text-sm font-medium text-white hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent'

  return (
    <div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-label={exhibit.title[lang]}
      className={`fixed inset-x-0 bottom-0 z-40 max-h-[68vh] overflow-y-auto overscroll-contain ${touring ? 'pb-36 md:pb-4' : ''} border-t border-white/15 bg-night/95 p-4 backdrop-blur md:top-14 md:right-0 md:bottom-0 md:left-auto md:max-h-none md:w-[440px] md:border-t-0 md:border-l`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex gap-2">
          <button
            type="button"
            disabled={!prev}
            onClick={() => prev && go(prev.id)}
            aria-label={prev ? `${t.prevExhibit} : ${prev.title[lang]}` : t.prevExhibit}
            className={navBtn}
          >
            ← <span className="hidden sm:inline">{t.prevExhibit}</span>
          </button>
          <button
            type="button"
            disabled={!next}
            onClick={() => next && go(next.id)}
            aria-label={next ? `${t.nextExhibit} : ${next.title[lang]}` : t.nextExhibit}
            className={navBtn}
          >
            <span className="hidden sm:inline">{t.nextExhibit}</span> →
          </button>
        </div>
        <button
          ref={closeBtn}
          type="button"
          onClick={close}
          className="rounded-full border border-white/30 px-4 py-1.5 text-sm font-medium text-white hover:bg-white/10"
        >
          ✕ {t.closeCard}
        </button>
      </div>
      <ExhibitCard key={exhibit.id} exhibit={exhibit} detail />
    </div>
  )
}

function close() {
  useUiStore.getState().setOpenId(null)
  clearFocus() // the camera glides back onto the rail
}
