import { useEffect, useState } from 'react'
import { useMotionOff } from '../../hooks/useMotionOff'
import { PLACEHOLDER_TEXT, TERMINAL_MESSAGE } from '../../data/story'
import { getStation } from '../../data/stations'
import { useT } from '../../i18n'
import { closePanel } from '../../lib/scenes'
import { copyText } from '../../lib/share'
import { useMuseumStore } from '../../store/useMuseumStore'
import { useUiStore } from '../../store/useUiStore'
import { PanelShell } from './PanelShell'

export const CURL_COMMAND = 'curl -sL musee-futurs-oublies.vercel.app'

/**
 * The contract every challenge game follows: it renders inside the station's panel and calls
 * `onComplete()` when solved or skipped. The story only reads the resulting key from the store,
 * so a game can be swapped in without touching the narrative.
 */
function GameSlot({ id, mission }: { id: 'wall' | 'salon'; mission: string }) {
  const t = useT()
  const lang = useMuseumStore((s) => s.language)
  const st = getStation(id)!
  const complete = () => {
    useMuseumStore.getState().completeMission(mission)
    closePanel()
  }
  return (
    <PanelShell title={t.stations[id].name} icon={st.icon} onClose={closePanel} initial="[data-primary]">
      <p className="text-slate-100">{t.stations[id].desc}</p>
      {/* TODO-CHALLENGE: the real game mounts here and calls `complete()` on success or skip */}
      <div data-slot={id} className="mt-4 rounded-2xl border border-dashed border-white/25 p-5 text-center">
        <p className="text-sm text-slate-300">{PLACEHOLDER_TEXT[lang]}</p>
      </div>
      <button type="button" data-primary onClick={complete} className="mt-4 w-full rounded-full bg-memory px-5 py-2 font-semibold text-night hover:bg-white">
        {t.curatorNext} →
      </button>
    </PanelShell>
  )
}

/** Casse-site — the Wall of Forgetting. Gives the key "The end of the trip". */
export function WallPanel() {
  return <GameSlot id="wall" mission="incident" />
}

/** CGI All in — the Salon of Chance. Optional: never blocks the story. */
export function SalonPanel() {
  return <GameSlot id="salon" mission="salon" />
}

/**
 * curl-moi ça — the terminal receives the message from 2046 (key "The message").
 * TODO-CHALLENGE: the same text will be served by the real `curl` endpoint (text/plain, 80 columns);
 * this panel will then fetch that endpoint instead of showing the static copy.
 */
export function TerminalPanel() {
  const t = useT()
  const off = useMotionOff()
  const lang = useMuseumStore((s) => s.language)
  const announce = useUiStore((s) => s.announce)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const id = window.setTimeout(() => useMuseumStore.getState().completeMission('message'), off ? 0 : 1800)
    return () => window.clearTimeout(id)
  }, [off])

  const copy = async () => {
    const ok = await copyText(CURL_COMMAND)
    setCopied(ok)
    announce(ok ? t.copied : t.linkFailed, true)
    if (ok) window.setTimeout(() => setCopied(false), 2000)
  }
  return (
    <PanelShell title={t.stations.terminal.name} icon="🖥️" onClose={closePanel} initial="[data-primary]">
      <div className="rounded-xl border border-emerald-400/40 bg-black p-4 font-mono text-sm text-emerald-300 shadow-[inset_0_0_30px_rgba(16,185,129,0.15)]">
        <p>$ {CURL_COMMAND}</p>
        <pre className="mt-3 font-mono whitespace-pre-wrap text-emerald-100">
          {TERMINAL_MESSAGE[lang]}
          <span aria-hidden="true" className={`ml-0.5 inline-block h-4 w-2 translate-y-0.5 bg-emerald-300 ${off ? '' : 'animate-pulse'}`} />
        </pre>
      </div>
      <div className="mt-4 flex gap-2">
        <button type="button" onClick={copy} className="flex-1 rounded-full border border-emerald-300/60 px-5 py-2 font-semibold text-emerald-200 hover:bg-white/10">
          📋 {copied ? t.copied : t.copy}
        </button>
        <button type="button" data-primary onClick={closePanel} className="flex-1 rounded-full bg-emerald-300 px-5 py-2 font-semibold text-night hover:bg-white">
          {t.closePanel}
        </button>
      </div>
    </PanelShell>
  )
}
