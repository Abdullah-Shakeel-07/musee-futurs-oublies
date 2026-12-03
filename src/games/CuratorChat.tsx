/*
 * Challenge: COPILOTE RESPONSABLE — the Curator's AI chat.
 * Mounted at the bottom of the Curator dialog. Replace the disabled placeholder with the chat
 * (input, answers in an aria-live region). Read the visit with `getProgressContext()` from
 * '../store/useMuseumStore' if the AI needs to know where the player is.
 */
import type { CuratorChatProps } from './types'

const TEXT = {
  fr: 'Poser une question · Bientôt',
  en: 'Ask a question · Coming soon',
}

export function CuratorChat({ lang }: CuratorChatProps) {
  return (
    <button
      type="button"
      disabled
      aria-disabled="true"
      className="w-full cursor-not-allowed rounded-full border border-dashed border-white/25 px-4 py-2 text-sm text-slate-400"
    >
      💬 {TEXT[lang]}
    </button>
  )
}
