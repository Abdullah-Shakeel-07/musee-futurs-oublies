/*
 * Challenge: CURL-MOI ÇA — "Le Terminal des Archives".
 * This station is the doorway to the real challenge: the SAME museum served as plain text to curl
 * (api/curl.ts, same data as the website). Reading the terminal's secret page (/journal) gives the
 * optional fragment: the website picks it up by itself (progress sync), or the visitor can read the
 * same page here when they have no terminal (accessibility, never blocked).
 *
 * Fills the Terminal station's dialog. Calls `onWin()` for the optional fragment `frag-terminal`.
 */
import { useState } from 'react'
import { useMotionOff } from '../hooks/useMotionOff'
import { copyText } from '../lib/share'
import type { GameProps } from './types'

const site = () => window.location.origin.replace(/^https?:\/\//, '')
/** The official command (used by the jury) */
const curlCommand = (path = '') => `curl -sL --max-time 10 ${site()}${path}`

const TEXT = {
  fr: {
    intro: 'Ce musée existe aussi dans le terminal. Même contenu, même mémoire : tape la commande.',
    cmds: [
      ['', 'l’accueil et la liste des commandes'],
      ['/timeline', 'la frise 2006 → 2046'],
      ['/journal', 'le journal secret (fragment facultatif)'],
    ] as [string, string][],
    secret: 'Lis la page /journal dans ton terminal : le souvenir apparaîtra ici tout seul (si tu es connecté à un profil).',
    noTerminal: 'Pas de terminal ? Lire le journal ici',
    copy: 'Copier',
    copied: 'Copié !',
    log: 'Journal de bord, 2046',
    entries: ['« Je me suis réveillé dans un couloir de verre. Juste un bourdonnement, comme une mémoire qui cherche sa fréquence. »', '« Je suis revenu. J’ai une mission, mais plus le pourquoi. Le terminal se souvient de ce que le navigateur oublie. »'],
    tryAlso: 'Essaie aussi : ',
    restore: 'curl -X POST -d action=listen …/exhibit/<id>/restore',
    restoreNote: 'restaure un souvenir depuis le terminal, visible ensuite sur le site.',
  },
  en: {
    intro: 'This museum also lives in the terminal. Same content, same memory: type the command.',
    cmds: [
      ['', 'home and the list of commands'],
      ['/timeline', 'the 2006 → 2046 timeline'],
      ['/journal', 'the secret logbook (optional fragment)'],
    ] as [string, string][],
    secret: 'Read the /journal page in your terminal: the memory will appear here by itself (if you are signed in to a profile).',
    noTerminal: 'No terminal? Read the logbook here',
    copy: 'Copy',
    copied: 'Copied!',
    log: 'Logbook, 2046',
    entries: ['“I woke up in a glass corridor. Just a hum, like a memory searching for its frequency.”', '“I am back. I have a mission, but no longer the why. The terminal remembers what the browser forgets.”'],
    tryAlso: 'Also try: ',
    restore: 'curl -X POST -d action=listen …/exhibit/<id>/restore',
    restoreNote: 'restores a memory from the terminal, then shows on the website.',
  },
}

export function TerminalGame({ onWin, won, lang }: GameProps) {
  const t = TEXT[lang]
  const off = useMotionOff()
  const [copied, setCopied] = useState<string | null>(null)
  const [shown, setShown] = useState(false)

  const copy = async (path: string) => {
    const ok = await copyText(curlCommand(path))
    setCopied(ok ? path : null)
    if (ok) window.setTimeout(() => setCopied(null), 1800)
  }

  return (
    <div>
      <p className="text-sm text-slate-100">{t.intro}</p>
      <div className="mt-3 rounded-xl border border-emerald-400/40 bg-black p-3 font-mono text-xs text-emerald-300 shadow-[inset_0_0_30px_rgba(16,185,129,0.15)] sm:text-sm">
        <p>$ archives --open</p>
        {t.cmds.map(([path, desc], i) => (
          <div key={path || 'home'} className="mt-2">
            <p className="text-emerald-200"># {desc}</p>
            <div className="flex items-start justify-between gap-2">
              <p className="break-all text-white">
                $ {curlCommand(path)}
                {i === t.cmds.length - 1 && (
                  <span aria-hidden="true" className={`ml-0.5 inline-block h-4 w-2 translate-y-0.5 bg-emerald-300 ${off ? '' : 'animate-pulse'}`} />
                )}
              </p>
              <button
                type="button"
                data-primary={i === 0 || undefined}
                onClick={() => copy(path)}
                aria-label={`${t.copy}: ${curlCommand(path)}`}
                className="shrink-0 rounded border border-emerald-400/60 px-2 py-0.5 text-[11px] text-emerald-200 hover:bg-emerald-400/10"
              >
                {copied === path ? t.copied : t.copy}
              </button>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-slate-300">{t.secret}</p>
      <p className="mt-1 text-xs text-slate-400">
        {t.tryAlso}
        <code className="break-all">{t.restore}</code> — {t.restoreNote}
      </p>

      {!won && !shown && (
        <button type="button" onClick={() => setShown(true)} className="mt-3 w-full rounded-full border border-white/40 px-5 py-2 text-sm font-semibold text-white hover:bg-white/10">
          📖 {t.noTerminal}
        </button>
      )}
      {(shown || won) && (
        <div className="mt-3 rounded-xl border border-emerald-400/30 bg-black/60 p-3 text-sm text-emerald-100">
          <p className="font-mono text-xs text-emerald-300">{t.log}</p>
          {t.entries.map((e) => (
            <p key={e} className="mt-2 leading-relaxed">{e}</p>
          ))}
          {!won && (
            <button type="button" onClick={onWin} className="mt-3 rounded-full bg-emerald-300 px-4 py-1.5 text-sm font-semibold text-night hover:bg-white">
              ✓ OK
            </button>
          )}
        </div>
      )}
    </div>
  )
}
