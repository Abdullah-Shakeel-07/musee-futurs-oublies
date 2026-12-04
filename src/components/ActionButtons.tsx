import { useExitOpen, useFragments } from '../lib/progress'
import { leaveMuseum } from '../lib/scenes'
import { startTour, stopTour } from '../lib/tour'
import { setAmbient } from '../three/ambient'
import { useT } from '../i18n'
import { useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'

const base =
  'rounded-full border border-white/30 px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-white/15'

/** Starts or stops the guided tour. */
export function TourButton() {
  const t = useT()
  const active = useUiStore((s) => s.tourActive)
  return (
    <button
      type="button"
      data-close-on-click
      className={`${base} aria-pressed:border-past aria-pressed:bg-past aria-pressed:text-night`}
      aria-pressed={active}
      onClick={() => (active ? stopTour() : startTour())}
    >
      🧭 {active ? t.tourStop : t.tourStart}
    </button>
  )
}

/** Reopens the welcome screens. */
export function HelpButton() {
  const t = useT()
  const setOpen = useUiStore((s) => s.setOnboardingOpen)
  return (
    <button
      type="button"
      aria-label={t.help}
      title={t.help}
      onClick={() => setOpen(true)}
      className="h-9 w-9 rounded-full border border-white/30 text-sm font-bold text-white hover:bg-white/15"
    >
      ?
    </button>
  )
}

/** Opens the settings panel (on small screens it doubles as the compact menu). */
export function SettingsButton() {
  const t = useT()
  const setOpen = useUiStore((s) => s.setSettingsOpen)
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={t.settings}
      onClick={() => setOpen(true)}
      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/30 px-3 text-sm font-semibold text-white hover:bg-white/15"
    >
      <span aria-hidden="true">⚙</span>
      <span className="hidden md:inline">{t.settings}</span>
    </button>
  )
}

export function DonateButton() {
  const t = useT()
  const setOpen = useUiStore((s) => s.setDonateOpen)
  return (
    <button type="button" data-close-on-click className={base} onClick={() => setOpen(true)}>
      🎁 {t.donateOpen}
    </button>
  )
}

/** Opens the museum map (stations + gallery). */
export function MapButton() {
  const t = useT()
  const setPanel = useUiStore((s) => s.setPanel)
  return (
    <button type="button" data-close-on-click className={base} onClick={() => setPanel('map')}>
      🗺️ {t.mapButton}
    </button>
  )
}

/** Opens the Journal (always reachable), with the number of fragments found. */
export function JournalButton({ slim = false }: { slim?: boolean }) {
  const t = useT()
  const { count, total } = useFragments()
  const setPanel = useUiStore((s) => s.setPanel)
  const chips = useMuseumStore((s) => s.chips)
  return (
    <>
      <button
        type="button"
        data-close-on-click
        className={base}
        aria-label={`${t.journalLabel} — ${t.fragProgress(count, total)}`}
        onClick={() => setPanel('journal')}
      >
        📓 {t.journalLabel} {!slim && <span aria-hidden="true">{count}/{total}</span>}
      </button>
      {/* memory chips: the museum's small currency (the hotbar shows them when `slim`) */}
      {!slim && <span role="status" aria-label={t.chipsLabel(chips)} title={t.chipsLabel(chips)} className="rounded-full border border-past/50 px-2.5 py-1.5 text-sm font-semibold text-past">
        <span aria-hidden="true">🪙 {chips}</span>
      </span>}
    </>
  )
}

/** Shown once the way home is open: the visitor decides when to leave. */
export function ExitButton({ className = '' }: { className?: string }) {
  const t = useT()
  const open = useExitOpen()
  if (!open) return null
  return (
    <button
      type="button"
      data-close-on-click
      onClick={leaveMuseum}
      className={`rounded-full bg-memory px-5 py-2 text-sm font-semibold text-night shadow-[0_0_24px_rgba(196,181,253,0.6)] hover:bg-white motion-safe:animate-pulse ${className}`}
    >
      🌌 {t.exitEnter}
    </button>
  )
}

/** Sound on/off (the ambient soundtrack and the staircase hum). */
export function SoundButton() {
  const t = useT()
  const sound = useUiStore((s) => s.sound)
  const setSound = useUiStore((s) => s.setSound)
  return (
    <button
      type="button"
      aria-pressed={sound}
      aria-label={t.sound}
      title={sound ? t.soundOn : t.soundOff}
      onClick={() => {
        setSound(!sound)
        setAmbient(!sound)
      }}
      className="h-9 w-9 rounded-full border border-white/30 text-base text-white hover:bg-white/15 aria-pressed:border-future aria-pressed:bg-future aria-pressed:text-night"
    >
      <span aria-hidden="true">{sound ? '🔊' : '🔇'}</span>
    </button>
  )
}
