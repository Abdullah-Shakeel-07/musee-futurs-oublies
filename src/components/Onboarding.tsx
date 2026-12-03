import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useModal } from '../hooks/useModal'
import { useMotionOff } from '../hooks/useMotionOff'
import { useT } from '../i18n'
import { initialDeepLink } from '../lib/deeplink'
import { useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'

const ICONS = ['🕰️', '🧭', '💭']

/** Opens by itself once (after the intro in 3D), and again from the "?" button. */
export function Onboarding() {
  const open = useUiStore((s) => s.onboardingOpen)
  const view = useUiStore((s) => s.view)
  const introDone = useUiStore((s) => s.introDone)
  const onboarded = useMuseumStore((s) => s.onboarded)

  useEffect(() => {
    // visitors arriving through a shared exhibit link go straight to it
    if (!onboarded && !initialDeepLink && !open && (view === '2d' || introDone)) {
      useUiStore.getState().setOnboardingOpen(true)
    }
  }, [onboarded, open, view, introDone])

  return open ? <Slides /> : null
}

function Slides() {
  const t = useT()
  const off = useMotionOff()
  const setOnboarded = useMuseumStore((s) => s.setOnboarded)
  const setOpen = useUiStore((s) => s.setOnboardingOpen)
  const [step, setStep] = useState(0)
  const dialog = useRef<HTMLDivElement>(null)

  const finish = () => {
    setOnboarded(true)
    setOpen(false)
  }
  useModal(dialog, finish, '[data-primary]')

  const slides = [
    { title: t.ob1Title, text: t.ob1Text },
    { title: t.ob2Title, text: t.ob2Text },
    { title: t.ob3Title, text: t.ob3Text },
  ]
  const last = step === slides.length - 1
  const s = slides[step]

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4">
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ob-title"
        className="w-full max-w-md rounded-3xl border border-white/20 bg-night p-6 text-center shadow-2xl"
      >
        <p className="text-xs font-semibold tracking-widest text-memory uppercase">
          {t.obStep(step + 1, slides.length)}
        </p>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step}
            initial={off ? false : { opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={off ? { opacity: 0 } : { opacity: 0, x: -24 }}
            transition={{ duration: 0.2 }}
            className="min-h-64"
          >
            <p aria-hidden="true" className="mt-5 text-6xl">
              {ICONS[step]}
            </p>
            <h2 id="ob-title" className="mt-4 text-xl font-bold text-white sm:text-2xl">
              {s.title}
            </h2>
            <p className="mt-3 leading-relaxed text-slate-200">{s.text}</p>
          </motion.div>
        </AnimatePresence>

        <div aria-hidden="true" className="mt-2 flex justify-center gap-2">
          {slides.map((_, i) => (
            <span key={i} className={`h-2 w-2 rounded-full ${i === step ? 'bg-memory' : 'bg-white/25'}`} />
          ))}
        </div>

        <div className="mt-6 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={finish}
            className="rounded-full px-3 py-2 text-sm text-slate-300 underline hover:text-white"
          >
            {t.obSkip}
          </button>
          <div className="flex gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="rounded-full border border-white/30 px-5 py-2 text-sm font-medium text-white hover:bg-white/10"
              >
                {t.obBack}
              </button>
            )}
            <button
              type="button"
              data-primary
              onClick={() => (last ? finish() : setStep(step + 1))}
              className="rounded-full bg-memory px-5 py-2 text-sm font-semibold text-night hover:bg-white"
            >
              {last ? t.obStart : t.obNext}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
