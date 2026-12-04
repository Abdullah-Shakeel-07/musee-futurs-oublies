import { useEffect, useRef, useState } from 'react'
import { EXHIBITS } from '../../data/exhibits'
import { FRAGMENTS } from '../../lib/narrative'
import { useT } from '../../i18n'
import { calmMotion, goScene, resetAll } from '../../lib/scenes'
import { shareOrCopy } from '../../lib/share'
import { cine } from '../../three/cine'
import { setHum } from '../../three/ambient'
import { useMuseumStore } from '../../store/useMuseumStore'
import { useUiStore } from '../../store/useUiStore'
import { Stage, stagePanel } from './Stage'

/** Scene 5 — the way back: years count down from 2046 to 2026, then the summary and the credits. */
export function OutroUI() {
  const t = useT()
  const [p, setP] = useState(0)
  const [confirm, setConfirm] = useState(false)
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null)
  const { memory, visited, fragmentsFound, playerName, timeSpent, donated, setOutroSeen } = useMuseumStore()
  const announce = useUiStore((s) => s.announce)
  const title = useRef<HTMLHeadingElement>(null)
  const finished = p >= 1
  const skipped = useRef(false)

  useEffect(() => {
    setHum(true)
    const duration = (calmMotion() ? 3.5 : 5.5) * 1000
    const t0 = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const v = Math.min(1, (now - t0) / duration)
      if (!skipped.current) {
        cine.outroT = v
        setP(v)
      }
      if (v < 1 && !skipped.current) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      setHum(false)
    }
  }, [])
  const skip = () => {
    skipped.current = true
    cine.outroT = 1
    setP(1)
  }

  useEffect(() => {
    if (!finished) return
    setOutroSeen(true)
    announce(`${t.outroTitle}. ${t.outroText}`, true)
    title.current?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished])

  const total = EXHIBITS.length + donated.length
  const saved = Object.values(memory).filter((v) => v >= 80).length
  const stats: [string, string][] = [
    [t.sumMemories, `${saved} / ${Object.keys(memory).length}`],
    [t.sumVisited, `${Object.keys(visited).length} / ${total}`],
    [t.sumMissions, `${fragmentsFound.length} / ${FRAGMENTS.length}`],
    [t.sumTime, t.duration(timeSpent)],
  ]

  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}`
    const r = await shareOrCopy({ title: t.title, text: t.outroShareText, url })
    if (r === 'copied') announce(t.linkCopied)
    else if (r === 'failed') setFallbackUrl(url)
  }

  const year = Math.round(2046 - 20 * p)
  return (
    <Stage>
      {!finished ? (
        <div className={`${stagePanel} bg-night/50`}>
          <h1 className="text-sm font-semibold tracking-widest text-memory uppercase">{t.outroCount}</h1>
          <p aria-hidden="true" className="font-display mt-3 text-7xl font-extrabold text-white tabular-nums [text-shadow:0_0_30px_rgba(196,181,253,0.8)]">
            {year}
          </p>
          <button type="button" autoFocus onClick={skip} className="mt-4 rounded-full border border-white/40 px-6 py-2 font-semibold text-white hover:bg-white/10">
            {t.skipCinematic} ⏭
          </button>
        </div>
      ) : (
        <div className={`${stagePanel} max-w-xl`}>
          <h1 ref={title} tabIndex={-1} className="font-display text-2xl font-bold text-past outline-none sm:text-3xl">
            {t.outroTitle}{playerName ? `, ${playerName}` : ''}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-100 sm:text-lg">{t.outroText}</p>
          {fragmentsFound.includes('frag-terminal') && <p className="mt-2 text-sm text-future italic sm:text-base">{t.outroTerminal}</p>}

          <h2 className="mt-5 text-xs font-semibold tracking-widest text-memory uppercase">{t.outroSummary}</h2>
          <dl className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {stats.map(([label, value]) => (
              <div key={label} className="rounded-xl border border-white/15 bg-white/[0.04] px-2 py-3">
                <dd className="font-display text-lg font-bold text-white">{value}</dd>
                <dt className="mt-1 text-xs text-slate-300">{label}</dt>
              </div>
            ))}
          </dl>

          {fallbackUrl && (
            <input readOnly aria-label={t.copyLink} value={fallbackUrl} onFocus={(e) => e.currentTarget.select()} className="mt-3 w-full rounded-lg border border-white/30 bg-ink px-3 py-2 text-sm text-white" />
          )}

          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button type="button" onClick={share} className="rounded-full bg-past px-5 py-2 font-semibold text-night hover:bg-white">
              🔗 {t.shareWin}
            </button>
            <button type="button" onClick={() => goScene('hall', 'dark')} className="rounded-full border border-white/40 px-5 py-2 font-semibold text-white hover:bg-white/10">
              {t.visitAgain}
            </button>
            {!confirm ? (
              <button type="button" onClick={() => setConfirm(true)} className="rounded-full px-4 py-2 text-sm text-slate-300 underline hover:text-white">
                ↺ {t.startOverAdventure}
              </button>
            ) : (
              <div role="alertdialog" aria-label={t.startOverAdventure} className="w-full rounded-xl border border-red-400/60 bg-red-950/50 p-3 text-left">
                <p className="text-sm text-red-100">{t.resetAsk}</p>
                <div className="mt-2 flex gap-2">
                  <button type="button" onClick={resetAll} className="rounded-full bg-red-300 px-4 py-1.5 text-sm font-semibold text-night hover:bg-white">
                    {t.resetYes}
                  </button>
                  <button type="button" autoFocus onClick={() => setConfirm(false)} className="rounded-full border border-white/30 px-4 py-1.5 text-sm text-white hover:bg-white/10">
                    {t.resetNo}
                  </button>
                </div>
              </div>
            )}
          </div>
          <p className="mt-5 text-xs text-slate-300">{t.credits}</p>
        </div>
      )}
    </Stage>
  )
}
