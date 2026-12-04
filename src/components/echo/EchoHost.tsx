import { useUiStore } from '../../store/useUiStore'
import { EchoDevice } from './EchoDevice'
import { EchoPanel } from './EchoPanel'
import { HowEchoModal } from './HowEchoModal'

/** Mounted once in App: the docked device and, when opened, ÉCHO's dialog. */
export function EchoHost() {
  const open = useUiStore((s) => s.echoOpen)
  return (
    <>
      <EchoDevice />
      {open && <EchoPanel />}
      <HowEchoModal />
    </>
  )
}
