import { startTour, stopTour } from '../lib/tour'
import { useT } from '../i18n'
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
