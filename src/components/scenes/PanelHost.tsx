import { useUiStore } from '../../store/useUiStore'
import { SalonPanel, TerminalPanel, WallPanel } from './StationPanels'

/** Renders the dialog of the station the visitor is standing at (the camera is already there). */
export function PanelHost() {
  const panel = useUiStore((s) => s.panel)
  switch (panel) {
    case 'wall':
      return <WallPanel />
    case 'salon':
      return <SalonPanel />
    case 'terminal':
      return <TerminalPanel />
    default:
      return null
  }
}
