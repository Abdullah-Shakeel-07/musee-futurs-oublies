import { useEffect, useRef } from 'react'
import { useT } from '../i18n'
import { useExitOpen } from '../lib/progress'
import { leaveMuseum } from '../lib/scenes'
import { useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'
import { END_YEAR, NOW_YEAR, ROOM_COLORS, START_YEAR, yearToZ, zToYear, type Placed } from './layout'
import { nav, railTo } from './nav'

const SPAN = END_YEAR - START_YEAR
const pct = (year: number) => `${((year - START_YEAR) / SPAN) * 100}%`

/** Bottom bar: where you are between 2006 and 2046. Click or drag to jump; arrow keys work too. */
export function Minimap({ placed }: { placed: Placed[] }) {
  const t = useT()
  const lang = useMuseumStore((s) => s.language)
  const year = useUiStore((s) => s.currentYear)
  const exitOpen = useExitOpen()
  const track = useRef<HTMLDivElement>(null)
  const marker = useRef<HTMLDivElement>(null)

  // Marker follows the camera smoothly without re-rendering React
  useEffect(() => {
    let raf = 0
    const tick = () => {
      const f = Math.min(1, Math.max(0, (zToYear(nav.z) - START_YEAR) / SPAN))
      if (marker.current) marker.current.style.left = `${f * 100}%`
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  const jump = (clientX: number) => {
    const r = track.current?.getBoundingClientRect()
    if (!r) return
    const f = Math.min(1, Math.max(0, (clientX - r.left) / r.width))
    railTo(yearToZ(START_YEAR + f * SPAN))
  }

  const step = (dy: number) => railTo(yearToZ(Math.round(zToYear(nav.targetZ)) + dy))

  return (
    <div className="pointer-events-auto bg-gradient-to-t from-night/90 to-transparent px-8 pt-6 pb-4">
      <div className="relative mx-auto max-w-4xl">
        <div
          ref={track}
          role="slider"
          tabIndex={0}
          aria-label={t.timelineNav}
          aria-valuemin={START_YEAR}
          aria-valuemax={END_YEAR}
          aria-valuenow={year}
          aria-valuetext={t.yearIs(year)}
          className="relative flex h-10 cursor-pointer touch-none items-center"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            jump(e.clientX)
          }}
          onPointerMove={(e) => {
            if (e.buttons) jump(e.clientX)
          }}
          onKeyDown={(e) => {
            const d =
              e.key === 'ArrowRight' || e.key === 'ArrowUp'
                ? 1
                : e.key === 'ArrowLeft' || e.key === 'ArrowDown'
                  ? -1
                  : 0
            if (d) {
              e.preventDefault()
              e.stopPropagation() // keep the scene's own arrow-key handling out of it
              step(d)
            } else if (e.key === 'Home' || e.key === 'End') {
              e.preventDefault()
              railTo(yearToZ(e.key === 'Home' ? START_YEAR : END_YEAR))
            }
          }}
        >
          <div className="h-1.5 w-full rounded-full bg-gradient-to-r from-past via-white/80 to-memory/60" />
          {/* 2026 notch */}
          <div
            aria-hidden="true"
            className="absolute top-1/2 h-5 w-0.5 -translate-y-1/2 bg-white"
            style={{ left: pct(NOW_YEAR) }}
          />
          {/* one dot per exhibit */}
          {placed.map((p) => (
            <span
              key={p.exhibit.id}
              aria-hidden="true"
              title={`${p.exhibit.year} — ${p.exhibit.title[lang]}`}
              className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-night"
              style={{ left: pct(p.exhibit.year), background: ROOM_COLORS[p.exhibit.room] }}
            />
          ))}
          <div
            ref={marker}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
          >
            <div className="h-5 w-5 rounded-full border-2 border-white bg-future shadow-[0_0_14px_4px_rgba(125,211,252,0.8)]" />
            <span className="absolute -top-7 left-1/2 -translate-x-1/2 rounded bg-white px-1.5 py-0.5 text-xs font-bold text-night tabular-nums">
              {year}
            </span>
          </div>
        </div>
        <div aria-hidden="true" className="relative mt-1 h-4 text-xs text-slate-300">
          <span className="absolute left-0">{START_YEAR}</span>
          <span className="absolute -translate-x-1/2" style={{ left: pct(NOW_YEAR) }}>
            {NOW_YEAR}
          </span>
          <span className="absolute right-0">{END_YEAR}</span>
        </div>
      {exitOpen && (
        // the open Archive door, marked at the end of the gallery
        <button
          type="button"
          onClick={leaveMuseum}
          aria-label={t.exitEnter}
          title={t.exitHallLabel}
          className="pointer-events-auto absolute -top-9 right-0 grid size-11 translate-x-1/2 place-items-center rounded-full border-2 border-memory bg-night/80 text-lg shadow-[0_0_18px_rgba(196,181,253,0.9)] hover:bg-memory/30 motion-safe:animate-pulse"
        >
          <span aria-hidden="true">🌌</span>
        </button>
      )}
      </div>
    </div>
  )
}
