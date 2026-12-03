import { useEffect, useState } from 'react'
import { useMotionOff } from '../../hooks/useMotionOff'
import { MISSIONS } from '../../data/missions'
import { getStation } from '../../data/stations'
import { useT } from '../../i18n'
import { closePanel } from '../../lib/scenes'
import { copyText } from '../../lib/share'
import { useExitOpen, useMissions } from '../../lib/progress'
import { useMuseumStore } from '../../store/useMuseumStore'
import { useUiStore } from '../../store/useUiStore'
import { PanelShell } from './PanelShell'

export const CURL_COMMAND = 'curl -sL musee-futurs-oublies.vercel.app'

function ComingSoon({ id }: { id: 'wall' | 'salon' }) {
  const t = useT()
  const st = getStation(id)!
  return (
    <PanelShell title={t.stations[id].name} icon={st.icon} onClose={closePanel} initial="[data-primary]">
      <p className="text-slate-100">{t.stations[id].desc}</p>
      <div className="mt-4 rounded-2xl border border-dashed border-white/25 p-5 text-center">
        <p className="font-display text-xl font-bold text-past">{t.comingSoonTitle}</p>
        <p className="mt-1 text-sm text-slate-300">{t.comingSoonText}</p>
      </div>
      <button type="button" data-primary onClick={closePanel} className="mt-4 w-full rounded-full border border-white/40 px-5 py-2 font-semibold text-white hover:bg-white/10">
        {t.closePanel}
      </button>
    </PanelShell>
  )
}

/** TODO-CHALLENGE: Casse-site — the "Wall of Forgetting" game replaces this placeholder (then completeMission('wall')). */
export function WallPanel() {
  return <ComingSoon id="wall" />
}

/** TODO-CHALLENGE: CGI All in — the "Salon of Chance" game replaces this placeholder (then completeMission('salon')). */
export function SalonPanel() {
  return <ComingSoon id="salon" />
}

/** TODO-CHALLENGE: curl-moi ça — the terminal currently only shows the command to copy. */
export function TerminalPanel() {
  const t = useT()
  const off = useMotionOff()
  const announce = useUiStore((s) => s.announce)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    useMuseumStore.getState().completeMission('terminal') // "Visit the Archive Terminal"
  }, [])

  const copy = async () => {
    const ok = await copyText(CURL_COMMAND)
    setCopied(ok)
    announce(ok ? t.copied : t.linkFailed, true)
    if (ok) window.setTimeout(() => setCopied(false), 2000)
  }
  return (
    <PanelShell title={t.stations.terminal.name} icon="🖥️" onClose={closePanel} initial="[data-primary]">
      <div className="rounded-xl border border-emerald-400/40 bg-black p-4 font-mono text-sm text-emerald-300 shadow-[inset_0_0_30px_rgba(16,185,129,0.15)]">
        <p>$ archives --open</p>
        <p className="mt-2 text-emerald-200">{t.terminalIntro}</p>
        <p className="mt-2 break-all text-white">
          $ {CURL_COMMAND}
          <span aria-hidden="true" className={`ml-0.5 inline-block h-4 w-2 translate-y-0.5 bg-emerald-300 ${off ? '' : 'animate-pulse'}`} />
        </p>
      </div>
      <button
        type="button"
        data-primary
        onClick={copy}
        className="mt-4 w-full rounded-full bg-emerald-300 px-5 py-2 font-semibold text-night hover:bg-white"
      >
        📋 {copied ? t.copied : t.copy}
      </button>
    </PanelShell>
  )
}

export function BoardPanel() {
  const t = useT()
  const lang = useMuseumStore((s) => s.language)
  const { list, count, total } = useMissions()
  const exitOpen = useExitOpen()
  return (
    <PanelShell title={t.missionsTitle} icon="🎯" onClose={closePanel}>
      <p className="text-sm text-slate-200">{t.missionProgress(count, total)}</p>
      <div
        role="progressbar"
        aria-label={t.missionsTitle}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={count}
        className="mt-2 h-3 overflow-hidden rounded-full bg-white/10"
      >
        <div className="h-full rounded-full bg-gradient-to-r from-memory to-future" style={{ width: `${(count / MISSIONS.length) * 100}%` }} />
      </div>
      <ul className="mt-4 space-y-2">
        {list.map(({ mission, done }) => (
          <li key={mission.id} className={`rounded-xl border p-3 ${done ? 'border-emerald-400/50 bg-emerald-400/10' : 'border-white/15'}`}>
            <p className="flex items-start gap-2 font-semibold text-white">
              <span aria-hidden="true">{done ? '✅' : '⬜'}</span>
              <span className="flex-1">{mission.title[lang]}</span>
              <span className="text-xs font-normal text-slate-300">{done ? t.missionDone : t.missionTodo}</span>
            </p>
            {!done && <p className="mt-1 pl-7 text-sm text-slate-300">{mission.hint[lang]}</p>}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-memory">{exitOpen ? t.exitOpenMsg : t.exitClosed}</p>
    </PanelShell>
  )
}
