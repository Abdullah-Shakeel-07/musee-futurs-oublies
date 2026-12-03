import { unlockVaultFlow } from '../../lib/scenes'
import { useUiStore } from '../../store/useUiStore'
import { CuratorPanel } from './CuratorPanel'
import { MapPanel } from './MapPanel'
import { BoardPanel, SalonPanel, TerminalPanel, WallPanel } from './StationPanels'
import { VaultPanel } from './VaultPanel'

/** Renders the dialog chosen by `ui.panel` (opened from a 3D object, a button or the map). */
export function PanelHost() {
  const panel = useUiStore((s) => s.panel)
  switch (panel) {
    case 'curator':
      return <CuratorPanel />
    case 'vault':
      return <VaultPanel onUnlock={() => unlockVaultFlow()} />
    case 'wall':
      return <WallPanel />
    case 'salon':
      return <SalonPanel />
    case 'terminal':
      return <TerminalPanel />
    case 'board':
      return <BoardPanel />
    case 'map':
      return <MapPanel />
    default:
      return null
  }
}
