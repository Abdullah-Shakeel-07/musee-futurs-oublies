import { useRef, useState } from 'react'
import { useMotionOff } from '../hooks/useMotionOff'
import { useT } from '../i18n'
import { fragmentColor } from '../lib/archive'
import { JOURNEY, flyToJourney, journeyStates, type JourneyId } from '../lib/journey'
import { HALL_NEEDED, hallCount, useExitOpen, useFragments } from '../lib/progress'
import { useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'

type Tip = { id: JourneyId | 'chips'; x: number; y: number }

/**
 * The "Parcours / Journey" bar: one icon per stop of the visit (locked → discovered → completed),
 * the memory-chip balance, and a tooltip on hover / keyboard focus / tap. A click on a discovered stop goes there.
 */
export function Hotbar({ chips = true }: { chips?: boolean }) {
  const t = useT()
  const off = useMotionOff()
  const balance = useMuseumStore((s) => s.chips)
  const seen = useMuseumStore((s) => s.seen)
  const outroSeen = useMuseumStore((s) => s.outroSeen)
  const revealed = useUiStore((s) => s.archiveRevealed)
  const finished = outroSeen || revealed
  const fresh = useUiStore((s) => s.journeyNew)
  const { found, count, total } = useFragments()
  const [tip, setTip] = useState<Tip | null>(null)
  const pointer = useRef<string>('mouse')
  const states = journeyStates(seen, found, finished)
  const archiveOpen = useExitOpen()
  // the Archive stop says plainly whether it is open, or how many fragments are still missing
  const statusOf = (id: JourneyId, state: 'locked' | 'found' | 'done') =>
    id === 'archive' && state !== 'done'
      ? archiveOpen
        ? t.objArchiveShort
        : t.archiveMissing(Math.max(1, HALL_NEEDED - hallCount(found)))
      : j.status[state]
  const j = t.journey

  const show = (id: Tip['id'], el: HTMLElement) => {
    const r = el.getBoundingClientRect()
    setTip({ id, x: Math.min(Math.max(r.left + r.width / 2, 130), window.innerWidth - 130), y: r.bottom + 8 })
    if (id !== 'chips') useUiStore.setState((u) => ({ journeyNew: u.journeyNew.filter((x) => x !== id) }))
  }
  const hide = () => setTip(null)

  const stop = tip && tip.id !== 'chips' ? JOURNEY.find((s) => s.id === tip.id) : undefined
  const stopText = stop ? j.stations[stop.id] : undefined
  const stopState = stop ? states[stop.id] : 'locked'

  return (
    <div className="mc-panel pointer-events-auto relative flex items-center gap-2 px-2 py-1.5" onMouseLeave={hide} onKeyDown={(e) => e.key === 'Escape' && tip && (e.stopPropagation(), hide())}>
      <ul aria-label={`${j.title} — ${t.fragmentsCount(count, total)}`} className="flex items-center gap-1">
        {JOURNEY.map((s) => {
          const state = states[s.id]
          const name = j.stations[s.id].name
          const label = `${name} — ${statusOf(s.id, state)}${fresh.includes(s.id) ? ` — ${j.isNew}` : ''}`
          const color = s.fragment ? fragmentColor(s.fragment) : s.id === 'echo' ? '#7dd3fc' : '#c4b5fd'
          return (
            <li key={s.id} className="relative">
              <button
                type="button"
                aria-label={label}
                aria-describedby={tip?.id === s.id ? 'journey-tip' : undefined}
                aria-disabled={state === 'locked'}
                className={`mc-slot ${state === 'locked' ? 'cursor-default' : 'cursor-pointer'} ${s.id === 'archive' && state === 'found' && !off ? 'animate-pulse' : ''}`}
                style={state !== 'locked' ? { borderColor: color, boxShadow: `0 0 ${s.id === 'archive' && state === 'found' ? 16 : 10}px ${color}${s.id === 'archive' && state === 'found' ? 'cc' : '88'}` } : undefined}
                onPointerDown={(e) => (pointer.current = e.pointerType)}
                onMouseEnter={(e) => show(s.id, e.currentTarget)}
                onFocus={(e) => show(s.id, e.currentTarget)}
                onBlur={hide}
                onClick={(e) => {
                  if (state === 'locked') return show(s.id, e.currentTarget) // a tap on a locked stop just explains it
                  if (pointer.current === 'touch' && tip?.id !== s.id) return show(s.id, e.currentTarget) // first tap: tooltip
                  hide()
                  flyToJourney(s.id)
                }}
              >
                <span aria-hidden="true" className={state === 'locked' ? 'opacity-60 grayscale brightness-75' : ''}>
                  {s.icon}
                </span>
                {state === 'done' && (
                  <span aria-hidden="true" className="absolute -right-1 -bottom-1 grid size-3.5 place-items-center rounded-full bg-emerald-400 text-[9px] font-black text-night">
                    ✓
                  </span>
                )}
                {fresh.includes(s.id) && (
                  <span aria-hidden="true" className={`absolute -top-2 left-1/2 -translate-x-1/2 rounded bg-past px-1 text-[8px] leading-3 font-black whitespace-nowrap text-night ${off ? '' : 'animate-bounce'}`}>
                    {j.isNew}
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
      {chips && (
        <button
          type="button"
          className="font-pixel flex cursor-help items-center gap-1 pl-1 text-[10px] text-amber-200"
          aria-label={`${j.chipsName} : ${balance}. ${j.chipsTip}`}
          aria-describedby={tip?.id === 'chips' ? 'journey-tip' : undefined}
          onMouseEnter={(e) => show('chips', e.currentTarget)}
          onFocus={(e) => show('chips', e.currentTarget)}
          onBlur={hide}
          onClick={(e) => show('chips', e.currentTarget)}
        >
          <span aria-hidden="true">🪙</span>
          <span aria-hidden="true">{balance}</span>
        </button>
      )}

      {tip && (
        <div
          id="journey-tip"
          role="tooltip"
          style={{ left: tip.x, top: tip.y }}
          className="pointer-events-none fixed z-50 w-60 -translate-x-1/2 rounded-xl border border-white/25 bg-night/95 p-3 text-left text-xs text-slate-100 shadow-2xl"
        >
          {tip.id === 'chips' ? (
            <>
              <p className="text-sm font-bold text-amber-200">🪙 {j.chipsName} : {balance}</p>
              <p className="mt-1">{j.chipsTip}</p>
            </>
          ) : (
            stop &&
            stopText && (
              <>
                <p className="text-sm font-bold text-white">
                  <span aria-hidden="true">{stop.icon} </span>
                  {stopText.name}
                </p>
                <p className="mt-1">{stopText.desc}</p>
                <p className="mt-1 text-slate-300">
                  {j.challenge} : {stopText.challenge}
                </p>
                <p className={`mt-1.5 font-semibold ${stopState === 'done' ? 'text-emerald-300' : stopState === 'found' ? 'text-past' : 'text-slate-400'}`}>
                  {stopState === 'done' ? '✓ ' : ''}
                  {statusOf(stop.id, stopState)}
                  {stopState !== 'locked' && <span className="font-normal text-slate-300"> · {j.go} ↵</span>}
                </p>
              </>
            )
          )}
        </div>
      )}
    </div>
  )
}
