import { useT } from '../i18n'
import { nextTour, pauseTour, resumeTour, stopTour } from '../lib/tour'
import { EXHIBITS } from '../data/exhibits'
import { useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'

const btn =
  'rounded-full border border-white/30 px-4 py-1.5 text-sm font-semibold text-white hover:bg-white/15'

/** Pause / Resume, Next, Stop — shown while a guided tour is running (both views). */
export function TourBar() {
  const t = useT()
  const lang = useMuseumStore((s) => s.language)
  const donated = useMuseumStore((s) => s.donated)
  const { tourActive, tourPaused, tourIndex, tourTotal, tourId } = useUiStore()
  if (!tourActive) return null
  const current = [...EXHIBITS, ...donated].find((e) => e.id === tourId)

  return (
    <section
      aria-label={t.tourControls}
      className="fixed bottom-3 left-3 right-3 z-50 rounded-2xl border border-white/20 bg-night/95 p-3 shadow-2xl backdrop-blur md:right-auto md:bottom-6 md:left-6 md:w-[430px]"
    >
      <p className="text-xs font-semibold tracking-wide text-memory uppercase">
        {t.tourStep(tourIndex + 1, tourTotal)}
      </p>
      {current && (
        <p className="mt-0.5 truncate font-semibold text-white">
          {current.icon} {current.year} · {current.title[lang]}
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={btn} onClick={tourPaused ? resumeTour : pauseTour}>
          {tourPaused ? `▶ ${t.tourResume}` : `⏸ ${t.tourPause}`}
        </button>
        <button type="button" className={btn} onClick={nextTour}>
          ⏭ {t.tourNext}
        </button>
        <button type="button" className={btn} onClick={stopTour}>
          ⏹ {t.tourStop}
        </button>
      </div>
    </section>
  )
}
