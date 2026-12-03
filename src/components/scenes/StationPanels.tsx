import { useState } from 'react'
import { useMotionOff } from '../../hooks/useMotionOff'
import { getStation } from '../../data/stations'
import { useT } from '../../i18n'
import { discoverFragment } from '../../lib/fragments'
import { closePanel } from '../../lib/scenes'
import { FRAGMENTS } from '../../lib/narrative'
import { copyText } from '../../lib/share'
import { useMuseumStore } from '../../store/useMuseumStore'
import { useUiStore } from '../../store/useUiStore'
import { PanelShell } from './PanelShell'

export const CURL_COMMAND = 'curl -sL musee-futurs-oublies.vercel.app'

const btnPrimary = 'w-full rounded-full bg-memory px-5 py-2 font-semibold text-night hover:bg-white'
const btnGhost = 'w-full rounded-full border border-white/40 px-5 py-2 font-semibold text-white hover:bg-white/10'

/** The fragment a station gives, shown once it is in the Journal. */
function Revealed({ id }: { id: string }) {
  const t = useT()
  const lang = useMuseumStore((s) => s.language)
  const frag = FRAGMENTS.find((f) => f.id === id)
  if (!frag) return null
  return (
    <div className="mt-4 rounded-2xl border border-future/50 bg-future/10 p-4">
      <p className="text-xs font-semibold tracking-widest text-future uppercase">✦ {frag.title[lang]}</p>
      <p className="mt-1 text-base leading-relaxed text-white">{frag.text[lang]}</p>
      <p className="mt-2 text-xs text-slate-300">{t.fragmentGot}</p>
    </div>
  )
}

const useHas = (id: string) => useMuseumStore((s) => s.fragmentsFound.includes(id))

/**
 * TODO-CHALLENGE: Casse-site — the "Wall of Forgetting" game replaces this short placeholder.
 * When it is won, call `discoverFragment('frag-wall')`.
 */
export function WallPanel() {
  const t = useT()
  const st = getStation('wall')!
  const has = useHas('frag-wall')
  const [hits, setHits] = useState(0)
  const left = 3 - hits
  const hit = () => {
    setHits(hits + 1)
    useUiStore.getState().announce(t.wallLeft(Math.max(0, left - 1)), true)
    if (hits + 1 >= 3) discoverFragment('frag-wall')
  }
  return (
    <PanelShell title={t.stations.wall.name} icon={st.icon} onClose={closePanel} initial="[data-primary]">
      <p className="text-slate-100">{t.wallText}</p>
      <div aria-hidden="true" className="mt-3 grid grid-cols-6 gap-1">
        {Array.from({ length: 12 }, (_, i) => (
          <span
            key={i}
            className={`h-6 rounded-sm border border-rose-300/40 transition-opacity ${has || i < hits * 4 ? 'opacity-10' : 'bg-rose-400/20'}`}
          />
        ))}
      </div>
      {has ? (
        <Revealed id="frag-wall" />
      ) : (
        <button type="button" data-primary onClick={hit} className={`mt-4 ${btnPrimary}`}>
          🧱 {t.wallBreak} · {t.wallLeft(left)}
        </button>
      )}
      <button type="button" onClick={closePanel} className={`mt-3 ${btnGhost}`}>
        {t.closePanel}
      </button>
    </PanelShell>
  )
}

/**
 * TODO-CHALLENGE: CGI All in — the "Salon of Chance" game replaces this short placeholder.
 * When it is won, call `discoverFragment('frag-salon')`.
 */
export function SalonPanel() {
  const t = useT()
  const st = getStation('salon')!
  const has = useHas('frag-salon')
  const [picked, setPicked] = useState<number | null>(null)
  return (
    <PanelShell title={t.stations.salon.name} icon={st.icon} onClose={closePanel} initial="[data-primary]">
      <p className="text-slate-100">{t.salonText}</p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {[1, 2, 3].map((n) => (
          <button
            key={n}
            type="button"
            data-primary={n === 1 || undefined}
            disabled={has}
            onClick={() => {
              setPicked(n)
              discoverFragment('frag-salon')
            }}
            className={`rounded-xl border px-2 py-6 text-lg font-bold disabled:opacity-60 ${picked === n ? 'border-past bg-past/20 text-white' : 'border-white/30 text-white hover:bg-white/10'}`}
          >
            🂠 <span className="sr-only">{t.salonCard(n)}</span>
          </button>
        ))}
      </div>
      {has && <Revealed id="frag-salon" />}
      <button type="button" onClick={closePanel} className={`mt-3 ${btnGhost}`}>
        {t.closePanel}
      </button>
    </PanelShell>
  )
}

/** TODO-CHALLENGE: curl-moi ça — the terminal shows the command to copy; running it reveals the optional secret. */
export function TerminalPanel() {
  const t = useT()
  const off = useMotionOff()
  const announce = useUiStore((s) => s.announce)
  const [copied, setCopied] = useState(false)
  const has = useHas('frag-terminal')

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
      {has ? (
        <Revealed id="frag-terminal" />
      ) : (
        <button type="button" data-primary onClick={() => discoverFragment('frag-terminal')} className="mt-4 w-full rounded-full bg-emerald-300 px-5 py-2 font-semibold text-night hover:bg-white">
          ▶ {t.terminalRun}
        </button>
      )}
      <button type="button" onClick={copy} className={`mt-3 ${btnGhost}`}>
        📋 {copied ? t.copied : t.copy}
      </button>
    </PanelShell>
  )
}
