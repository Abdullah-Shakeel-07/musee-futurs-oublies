/*
 * Challenge: CURL-MOI ÇA — the Archive Terminal (optional secret fragment).
 * Shown inside the Terminal station's dialog. Replace the placeholder below with the game.
 * Rules: call `onWin()` once when won. Keep it short, keyboard-accessible, FR + EN.
 */
import { useState } from 'react'
import { useMotionOff } from '../hooks/useMotionOff'
import { copyText } from '../lib/share'
import type { GameProps } from './types'

export const CURL_COMMAND = 'curl -sL musee-futurs-oublies.vercel.app'

const TEXT = {
  fr: { intro: 'Ce musée existe aussi dans le terminal :', run: 'Lancer archives --open', copy: 'Copier', copied: 'Copié !' },
  en: { intro: 'This museum also lives in the terminal:', run: 'Run archives --open', copy: 'Copy', copied: 'Copied!' },
}

export function TerminalGame({ onWin, won, lang }: GameProps) {
  const t = TEXT[lang]
  const off = useMotionOff()
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    const ok = await copyText(CURL_COMMAND)
    setCopied(ok)
    if (ok) window.setTimeout(() => setCopied(false), 2000)
  }
  return (
    <div>
      <div className="rounded-xl border border-emerald-400/40 bg-black p-4 font-mono text-sm text-emerald-300 shadow-[inset_0_0_30px_rgba(16,185,129,0.15)]">
        <p>$ archives --open</p>
        <p className="mt-2 text-emerald-200">{t.intro}</p>
        <p className="mt-2 break-all text-white">
          $ {CURL_COMMAND}
          <span aria-hidden="true" className={`ml-0.5 inline-block h-4 w-2 translate-y-0.5 bg-emerald-300 ${off ? '' : 'animate-pulse'}`} />
        </p>
      </div>
      {!won && (
        <button type="button" data-primary onClick={onWin} className="mt-4 w-full rounded-full bg-emerald-300 px-5 py-2 font-semibold text-night hover:bg-white">
          ▶ {t.run}
        </button>
      )}
      <button type="button" onClick={copy} className="mt-3 w-full rounded-full border border-white/40 px-5 py-2 font-semibold text-white hover:bg-white/10">
        📋 {copied ? t.copied : t.copy}
      </button>
    </div>
  )
}
