import { UI } from '../../data/story'
import { unlockVaultFlow } from '../../lib/scenes'
import { useMuseumStore } from '../../store/useMuseumStore'
import { useUiStore } from '../../store/useUiStore'
import { Stage } from './Stage'

/**
 * Scene 3 — the lobby, "the box". In 3D you click the hatch itself (its tag says "Step in");
 * this button is the keyboard / screen-reader way, and the visible way in the 2D view.
 */
export function LobbyUI() {
  const lang = useMuseumStore((s) => s.language)
  const view = useUiStore((s) => s.view)
  const hidden = view === '3d'
  return (
    <Stage bottom>
      <div className="pointer-events-auto pb-6 sm:pb-10">
        <button
          type="button"
          autoFocus={!hidden}
          onClick={() => unlockVaultFlow()}
          className={`rounded-full bg-future px-10 py-3 text-lg font-bold text-night hover:bg-white ${hidden ? 'sr-only focus:not-sr-only' : ''}`}
        >
          {UI.stepIn[lang]} →
        </button>
      </div>
    </Stage>
  )
}
