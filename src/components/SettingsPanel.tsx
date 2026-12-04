import { useRef, useState } from 'react'
import { useModal } from '../hooks/useModal'
import { useT } from '../i18n'
import { backToEntrance, goToArchive, jumpTo, resetAll } from '../lib/scenes'
import { HALL_NEEDED, hallCount, useExitOpen } from '../lib/progress'
import { webglAvailable } from '../lib/webgl'
import { setAmbient } from '../three/ambient'
import { useMuseumStore } from '../store/useMuseumStore'
import { useProfileSession } from '../store/profileSession'
import { useUiStore } from '../store/useUiStore'
import type { Lang } from '../types'
import { useActiveScene } from '../hooks/useActiveScene'
import { DonateButton, MapButton, TourButton } from './ActionButtons'
import { SearchBox } from './SearchBox'

const seg =
  'rounded-full border border-white/25 px-4 py-1.5 text-sm font-medium text-slate-100 hover:bg-white/10 aria-pressed:border-future aria-pressed:bg-future aria-pressed:text-night disabled:opacity-40'

function Switch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  const t = useT()
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <span className="text-slate-100">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={`${label} — ${checked ? t.on : t.off}`}
        onClick={() => onChange(!checked)}
        className="relative h-7 w-12 shrink-0 rounded-full bg-white/20 transition-colors aria-checked:bg-future"
      >
        <span
          aria-hidden="true"
          className={`absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white transition-transform motion-reduce:transition-none ${checked ? 'translate-x-5' : ''}`}
        />
      </button>
    </div>
  )
}

const h = 'mt-5 mb-1 text-xs font-semibold tracking-widest text-memory uppercase'
const goBtn =
  'min-h-11 rounded-xl border border-white/25 px-4 py-2 text-left text-sm font-semibold text-white hover:bg-white/10 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 disabled:opacity-40'

/** Settings: language, 2D/3D, readable mode, reduced motion, sound, reset (with confirmation). */
export function SettingsPanel() {
  const open = useUiStore((s) => s.settingsOpen)
  return open ? <Panel /> : null
}

function Panel() {
  const t = useT()
  const { language, setLanguage, readableMode, setReadableMode, reducedMotion, setReducedMotion } =
    useMuseumStore()
  const { view, setView, sound, setSound, setSettingsOpen } = useUiStore()
  const { profile, profiles, switchProfile } = useProfileSession()
  const [confirming, setConfirming] = useState(false)
  const dialog = useRef<HTMLDivElement>(null)
  const close = () => setSettingsOpen(false)
  useModal(dialog, close)

  const scene = useActiveScene()
  const canGl = webglAvailable()
  const archiveOpen = useExitOpen()
  const missing = Math.max(1, HALL_NEEDED - hallCount(useMuseumStore((s) => s.fragmentsFound)))
  const go = (fn: () => void) => () => {
    close()
    fn()
  }
  const doReset = () => {
    resetAll() // back to the landing scene
    setConfirming(false)
    close()
  }

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/60"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        className="absolute inset-y-0 right-0 w-[min(94vw,380px)] overflow-y-auto border-l border-white/20 bg-night p-5 shadow-2xl"
        // tour / donate buttons placed here (small screens) close the panel first
        onClickCapture={(e) => {
          if ((e.target as HTMLElement).closest('[data-close-on-click]')) close()
        }}
      >
        <div className="flex items-center justify-between">
          <h2 id="settings-title" className="text-xl font-bold text-white">
            ⚙ {t.settings}
          </h2>
          <button
            type="button"
            onClick={close}
            className="rounded-full border border-white/30 px-4 py-1.5 text-sm text-white hover:bg-white/10"
          >
            ✕ {t.close}
          </button>
        </div>

        {/* Escape hatches: always there, whatever happens in the scene */}
        <h3 className={h}>{t.goTitle}</h3>
        <div className="flex flex-col gap-2">
          <button type="button" className={goBtn} onClick={go(() => jumpTo('plaza'))}>
            🏛️ {t.goHall}
          </button>
          <button type="button" className={goBtn} aria-disabled={!archiveOpen} onClick={archiveOpen ? go(goToArchive) : undefined} aria-describedby={archiveOpen ? undefined : 'go-archive-missing'}>
            🌌 {t.goArchive}
          </button>
          {!archiveOpen && (
            <p id="go-archive-missing" className="-mt-1 text-xs text-slate-300">
              🔒 {t.archiveMissing(missing)}
            </p>
          )}
          {scene !== 'entrance' && (
            <>
              <button type="button" className={goBtn} onClick={go(backToEntrance)}>
                🚪 {t.goEntrance}
              </button>
              <p className="-mt-1 text-xs text-slate-300">{t.goEntranceHint}</p>
            </>
          )}
          <button type="button" className={goBtn} onClick={go(() => setView(view === '3d' ? '2d' : '3d'))} disabled={view === '2d' && !canGl}>
            {view === '3d' ? `♿ ${t.view2d}` : `🧊 ${t.view3dShort}`}
          </button>
        </div>

        {/* Everything that used to crowd the top bar: search, tour, map, offer */}
        <div>
          <h3 className={h}>{t.searchLabel}</h3>
          <SearchBox onPick={close} />
          <div className="mt-3 flex flex-wrap gap-2" data-close-on-click>
            {scene === 'hall' && <TourButton />}
            {scene === 'hall' && <DonateButton />}
            {scene === 'hall' && <MapButton />}
          </div>
        </div>

        <h3 className={h}>{t.language}</h3>
        <div role="group" aria-label={t.language} className="flex gap-2">
          {(['fr', 'en'] as Lang[]).map((l) => (
            <button key={l} type="button" className={seg} aria-pressed={language === l} onClick={() => setLanguage(l)}>
              <span lang={l}>{l === 'fr' ? 'Français' : 'English'}</span>
            </button>
          ))}
        </div>

        <h3 className={h}>{t.settingsDisplay}</h3>
        <div role="group" aria-label={t.settingsDisplay} className="flex flex-wrap gap-2">
          <button type="button" className={seg} aria-pressed={view === '3d'} disabled={!canGl} onClick={() => setView('3d')}>
            {t.view3dShort}
          </button>
          <button type="button" className={seg} aria-pressed={view === '2d'} onClick={() => setView('2d')}>
            {t.view2dShort}
          </button>
        </div>
        {!canGl && <p className="mt-2 text-sm text-slate-300">{t.no3d}</p>}

        <div className="mt-3 divide-y divide-white/10">
          <Switch label={t.readableMode} checked={readableMode} onChange={setReadableMode} />
          <Switch label={t.reducedMotion} checked={reducedMotion} onChange={setReducedMotion} />
          <Switch
            label={t.sound}
            checked={sound}
            onChange={(v) => {
              setSound(v)
              setAmbient(v)
            }}
          />
        </div>

        {profile && (
          <>
            <h3 className={h}>{language === 'fr' ? 'Profil' : 'Profile'}</h3>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-100">
                {profiles.find((p) => p.id === profile)?.name ?? profile}
              </span>
              <button type="button" onClick={() => void switchProfile()} className={seg}>
                {profile === 'guest'
                  ? language === 'fr' ? 'Quitter l’invité' : 'Leave guest mode'
                  : language === 'fr' ? 'Changer de profil' : 'Switch profile'}
              </button>
            </div>
            {profile === 'guest' && (
              <p className="mt-2 text-sm text-slate-300">
                {language === 'fr' ? 'Mode invité : rien n’est enregistré.' : 'Guest mode: nothing is saved.'}
              </p>
            )}
          </>
        )}

        <h3 className={h}>{t.reset}</h3>
        {!confirming ? (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="rounded-full border border-red-400/60 px-4 py-1.5 text-sm font-medium text-red-200 hover:bg-red-950/50"
          >
            ↺ {t.reset}
          </button>
        ) : (
          <div role="alertdialog" aria-label={t.reset} className="rounded-xl border border-red-400/60 bg-red-950/40 p-3">
            <p className="text-sm text-red-100">{t.resetAsk}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={doReset}
                className="rounded-full bg-red-300 px-4 py-1.5 text-sm font-semibold text-night hover:bg-white"
              >
                {t.resetYes}
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => setConfirming(false)}
                className="rounded-full border border-white/30 px-4 py-1.5 text-sm text-white hover:bg-white/10"
              >
                {t.resetNo}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
