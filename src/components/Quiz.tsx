import { useState } from 'react'
import { motion } from 'framer-motion'
import { EXHIBITS } from '../data/exhibits'
import { useMotionOff } from '../hooks/useMotionOff'
import { useT } from '../i18n'
import { useMuseumStore } from '../store/useMuseumStore'
import { echoWrongAnswer } from '../lib/echoSignals'
import { useUiStore } from '../store/useUiStore'
import type { Exhibit } from '../types'

const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5)

export const QUIZ_REWARD = 40

export function Quiz({ exhibit, onClose }: { exhibit: Exhibit; onClose: () => void }) {
  const t = useT()
  const off = useMotionOff()
  const lang = useMuseumStore((s) => s.language)
  const restore = useMuseumStore((s) => s.restore)
  const markDone = useMuseumStore((s) => s.markDone)
  const announce = useUiStore((s) => s.announce)

  const root = EXHIBITS.find((e) => e.id === exhibit.roots)
  const [options] = useState(() => {
    const past = EXHIBITS.filter((e) => e.era === 'past')
    const others = shuffle(past.filter((e) => e.id !== root?.id)).slice(0, 2)
    return shuffle(root ? [root, ...others] : others)
  })
  const [wrong, setWrong] = useState<string[]>([])
  const [solved, setSolved] = useState(false)

  if (!root) return null

  const pick = (o: Exhibit) => {
    if (o.id === root.id) {
      restore(exhibit.id, QUIZ_REWARD)
      markDone(`quiz:${exhibit.id}`)
      useMuseumStore.getState().addConnection(exhibit.id) // Connections activity (+1 chip)
      setSolved(true)
      announce(`${t.restored} ${exhibit.title[lang]}`)
    } else {
      setWrong((w) => [...w, o.id])
      echoWrongAnswer('gallery')
      announce(t.quizWrong(root.year))
    }
  }

  return (
    <motion.div
      initial={off ? false : { opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-4 rounded-xl border border-memory/40 bg-ink/80 p-4"
    >
      {solved ? (
        <div className="text-center">
          <motion.p
            initial={off ? false : { scale: 0.6, rotate: -6 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 12 }}
            className="text-xl font-bold text-past"
          >
            ✨ {t.restored}
          </motion.p>
          <p className="mt-1 text-sm text-slate-300">{t.gained(QUIZ_REWARD)}</p>
          <button
            type="button"
            onClick={onClose}
            className="mt-3 rounded-full border border-white/25 px-4 py-1.5 text-sm text-slate-100 hover:bg-white/10"
          >
            {t.close}
          </button>
        </div>
      ) : (
        <fieldset>
          <legend className="mb-3 font-semibold text-white">{t.quizQuestion}</legend>
          <div className="flex flex-col gap-2">
            {options.map((o) => (
              <button
                key={o.id}
                type="button"
                disabled={wrong.includes(o.id)}
                onClick={() => pick(o)}
                className="rounded-lg border border-white/25 px-3 py-2 text-left text-slate-100 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50 disabled:line-through"
              >
                <span aria-hidden="true">{o.icon} </span>
                {o.title[lang]} <span className="text-slate-400">({o.year})</span>
              </button>
            ))}
          </div>
          {wrong.length > 0 && (
            <p className="mt-3 text-sm text-amber-200">{t.quizWrong(root.year)}</p>
          )}
          <button
            type="button"
            onClick={onClose}
            className="mt-3 text-sm text-slate-300 underline hover:text-white"
          >
            {t.close}
          </button>
        </fieldset>
      )}
    </motion.div>
  )
}
