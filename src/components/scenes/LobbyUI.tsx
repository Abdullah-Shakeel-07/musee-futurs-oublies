import { useEffect, useRef } from 'react'
import { useT } from '../../i18n'
import { goScene } from '../../lib/scenes'
import { useMuseumStore } from '../../store/useMuseumStore'
import { useUiStore } from '../../store/useUiStore'
import { MissionsButton } from '../ActionButtons'
import { Stage, stagePanel } from './Stage'

/** Scene 3 — the lobby: talk to the Curator, examine the vault. (Also the 2D equivalent of the 3D objects.) */
export function LobbyUI() {
  const t = useT()
  const unlocked = useMuseumStore((s) => s.vaultUnlocked)
  const setPanel = useUiStore((s) => s.setPanel)
  const first = useRef<HTMLButtonElement>(null)
  useEffect(() => first.current?.focus(), [])
  const btn = 'rounded-full border border-white/40 px-5 py-2 font-semibold text-white hover:bg-white/10'
  return (
    <Stage bottom>
      <div className={stagePanel}>
        <h1 className="font-display text-xl font-bold text-white sm:text-2xl">{t.lobbyTitle}</h1>
        <p className="mt-2 leading-relaxed text-slate-100">{t.lobbyText}</p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <button ref={first} type="button" className={btn} onClick={() => setPanel('curator')}>
            🔮 {t.talkCurator}
          </button>
          <button type="button" className={btn} onClick={() => setPanel('vault')}>
            {unlocked ? '🔓' : '🔒'} {t.examineVault}
          </button>
          <MissionsButton />
        </div>
        {unlocked && (
          <button
            type="button"
            onClick={() => goScene('hall', 'light')}
            className="mt-4 rounded-full bg-memory px-6 py-2.5 font-bold text-night hover:bg-white"
          >
            {t.enterHall} →
          </button>
        )}
      </div>
    </Stage>
  )
}
