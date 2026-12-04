/*
 * Challenge: CYBER ESCAPE — « Cyber Escape Challenge » (the vault's mission, 3 puzzles).
 *   vault-1  Cryptography      Caesar cipher: turn the wheel, decode the capsule's message.
 *   vault-2  Cryptography      Second message: stage 1's answer is the key (the shift).
 *   vault-3  Digital forensics Read the vault's access log: who locked it from the inside?
 * Mounted in the vault dialog (lobby) and reachable again from the hall map. The visitor pass stays
 * as the accessible fallback (a visitor is never locked out).
 *
 * Rules: 10:00 timer (optional), −15 s per hint, −10 s per wrong answer. Playable by keyboard (wheel =
 * ← →, or the ◀ ▶ buttons), FR + EN, no external assets. Each puzzle reports its id (vault-N) to ÉCHO.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useMotionOff } from '../hooks/useMotionOff'
import { echoSolved, echoWrongAnswer } from '../lib/echoSignals'
import { useMuseumStore } from '../store/useMuseumStore'
import { sfx } from './sfx'
import type { VaultPuzzleProps } from './types'

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
const N = ALPHABET.length
const STEP = 360 / N
const TIME = 600
const HINT_COST = 15
const WRONG_COST = 10
const IDS = ['vault-1', 'vault-2', 'vault-3'] as const

interface Stage {
  category: string
  title: string
  /** caesar: the clear text that gets enciphered; log: the question asked about the log */
  plain: string
  /** accepted answers (case, accents, spaces and dashes ignored) */
  answers: string[]
  shift: number
  hints: [string, string, string]
  log?: string[]
}

const LOG_FR = [
  'DATE       ACTION  UTILISATEUR   ORIGINE   RÉSULTAT',
  '2046-03-21 ACCES   l-oubli       -         REFUSÉ',
  '2046-03-21 ACCES   l-oubli       -         REFUSÉ',
  '2046-03-21 LECTURE guide-echo    -         OK',
  '2046-03-21 VERROU  voyageur-2046 interieur OK',
  '2046-03-22 ACCES   l-oubli       -         REFUSÉ',
  '2026-03-22 VERROU  inconnu       exterieur ECHEC',
]
const LOG_EN = [
  'DATE       ACTION  USER          ORIGIN    RESULT',
  '2046-03-21 ACCESS  l-oubli       -         DENIED',
  '2046-03-21 ACCESS  l-oubli       -         DENIED',
  '2046-03-21 READ    guide-echo    -         OK',
  '2046-03-21 LOCK    voyageur-2046 inside    OK',
  '2046-03-22 ACCESS  l-oubli       -         DENIED',
  '2026-03-22 LOCK    unknown       outside   FAILED',
]

const TEXT = {
  fr: {
    title: 'Cyber Escape Challenge',
    mission: 'La Capsule Temporelle',
    intro:
      'Mission : ouvrir le coffre avant que L’Oubli n’y accède. Tu as enfermé tes souvenirs ici, protégés par 3 épreuves de cybersécurité.',
    puzzle: (n: number, total: number) => `Épreuve ${n} sur ${total}`,
    encrypted: 'Message chiffré — touche un mot pour le décoder',
    logLabel: 'Journal d’accès du coffre (logs)',
    logAria: 'Journal d’accès du coffre, une ligne par événement',
    question: 'Question',
    wheelLabel: 'Roue de chiffrement : tourne l’anneau intérieur',
    shift: 'Décalage',
    left: 'Tourner à gauche',
    right: 'Tourner à droite',
    hints: (n: number) => `Indices (${n} utilisé${n > 1 ? 's' : ''}, −${HINT_COST} s chacun)`,
    hint: '💡 Un indice',
    answer: 'Ta réponse',
    submit: 'Valider',
    noTimer: 'Mode sans chronomètre',
    clock: 'Temps restant',
    wrong: `Ce n’est pas la bonne réponse (−${WRONG_COST} s).`,
    wrongFree: 'Ce n’est pas la bonne réponse.',
    next: (n: number) => `Bonne réponse ! Épreuve ${n} : un nouveau verrou apparaît…`,
    solved: 'Les 3 épreuves sont réussies : le fragment de mémoire est récupéré !',
    open: 'Ouvrir le coffre',
    replayDone: 'Terminer',
    lesson:
      'Ce que tu as appris : le chiffre de César date de la Rome antique et se casse en quelques secondes (on essaie les 25 décalages) ; aujourd’hui on utilise AES et RSA. Et un journal d’accès (logs) garde la trace de qui a fait quoi : c’est la base de l’analyse forensique.',
    over: 'Le temps est écoulé : les souvenirs se sont effacés…',
    retry: 'Réessayer',
    stages: [
      {
        category: 'Cryptographie',
        title: 'La capsule (2006)',
        plain: 'LA CLE EST QUATRE',
        answers: ['QUATRE', '4'],
        shift: 7, // the iPhone (2007) -> 7
        hints: [
          'Touche un mot : il se décode avec la position actuelle de la roue.',
          'Un téléphone a changé le monde en 2007 : son année donne le décalage.',
          'Le décalage est le dernier chiffre de 2007 : 7.',
        ],
      },
      {
        category: 'Cryptographie',
        title: 'Le second message',
        plain: 'CODE HORIZON',
        answers: ['HORIZON'],
        shift: 4, // = the number found in puzzle 1
        hints: [
          'Le mot trouvé à l’épreuve 1 est un nombre.',
          'Mets la roue sur ce nombre.',
          'Le décalage est 4. Touche chaque mot pour le décoder.',
        ],
      },
      {
        category: 'Criminalistique numérique (forensics)',
        title: 'Qui a fermé le coffre ?',
        plain: 'Quel utilisateur a verrouillé le coffre depuis l’intérieur, avec succès ?',
        answers: ['voyageur-2046', 'voyageur'],
        shift: 0,
        log: LOG_FR,
        hints: [
          'Ignore les lignes ACCES et LECTURE : cherche les lignes VERROU.',
          'Il y a deux lignes VERROU : une seule a réussi (OK), depuis l’intérieur.',
          'L’utilisateur de cette ligne est celui qui voyage : voyageur-2046.',
        ],
      },
    ] as Stage[],
  },
  en: {
    title: 'Cyber Escape Challenge',
    mission: 'The Time Capsule',
    intro:
      'Mission: open the vault before L’Oubli reaches it. You locked your memories in here, protected by 3 cybersecurity puzzles.',
    puzzle: (n: number, total: number) => `Puzzle ${n} of ${total}`,
    encrypted: 'Encrypted message — tap a word to decode it',
    logLabel: 'Vault access log',
    logAria: 'Vault access log, one line per event',
    question: 'Question',
    wheelLabel: 'Cipher wheel: turn the inner ring',
    shift: 'Shift',
    left: 'Turn left',
    right: 'Turn right',
    hints: (n: number) => `Hints (${n} used, −${HINT_COST} s each)`,
    hint: '💡 A hint',
    answer: 'Your answer',
    submit: 'Submit',
    noTimer: 'No-timer mode',
    clock: 'Time left',
    wrong: `That is not the right answer (−${WRONG_COST} s).`,
    wrongFree: 'That is not the right answer.',
    next: (n: number) => `Correct! Puzzle ${n}: a new lock appears…`,
    solved: 'All 3 puzzles solved: the memory fragment is recovered!',
    open: 'Open the vault',
    replayDone: 'Done',
    lesson:
      'What you learned: the Caesar cipher dates back to ancient Rome and is broken in seconds (just try the 25 shifts); today we use AES and RSA. And an access log keeps a trace of who did what: it is the basis of forensic analysis.',
    over: 'Time is up: the memories have faded…',
    retry: 'Try again',
    stages: [
      {
        category: 'Cryptography',
        title: 'The capsule (2006)',
        plain: 'THE KEY IS FOUR',
        answers: ['FOUR', '4'],
        shift: 7, // the iPhone (2007) -> 7
        hints: [
          'Tap a word: it decodes with the wheel’s current position.',
          'A phone changed the world in 2007: its year gives the shift.',
          'The shift is the last digit of 2007: 7.',
        ],
      },
      {
        category: 'Cryptography',
        title: 'The second message',
        plain: 'CODE HORIZON',
        answers: ['HORIZON'],
        shift: 4, // = the number found in puzzle 1
        hints: [
          'The word you found in puzzle 1 is a number.',
          'Set the wheel to that number.',
          'The shift is 4. Tap each word to decode it.',
        ],
      },
      {
        category: 'Digital forensics',
        title: 'Who locked the vault?',
        plain: 'Which user successfully locked the vault from the inside?',
        answers: ['voyageur-2046', 'voyageur'],
        shift: 0,
        log: LOG_EN,
        hints: [
          'Ignore the ACCESS and READ lines: look for the LOCK lines.',
          'There are two LOCK lines: only one succeeded (OK), from the inside.',
          'The user on that line is the one who travels: voyageur-2046.',
        ],
      },
    ] as Stage[],
  },
}

const mod = (a: number, n: number) => ((a % n) + n) % n
const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
const shiftLetter = (c: string, by: number) => {
  const i = ALPHABET.indexOf(c)
  return i < 0 ? c : ALPHABET[mod(i + by, N)]
}
const encrypt = (text: string, shift: number) =>
  [...text.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase()].map((c) => shiftLetter(c, shift)).join('')
const decryptWord = (word: string, shift: number) => [...word].map((c) => shiftLetter(c, -shift)).join('')

const clockText = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`

const btn =
  'rounded-lg border border-white/30 bg-white/5 px-3 py-2 text-sm font-semibold text-white hover:bg-white/10 focus-visible:ring-4 focus-visible:ring-amber-200 focus-visible:outline-none disabled:opacity-50'

export function VaultPuzzle({ onSolve, lang, replay = false }: VaultPuzzleProps) {
  const t = TEXT[lang]
  const off = useMotionOff()
  const [stage, setStage] = useState(0)
  const [rot, setRot] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [decoded, setDecoded] = useState<Record<number, string>>({})
  const [stageHints, setStageHints] = useState(0)
  const [hintsUsed, setHintsUsed] = useState(0)
  const [left, setLeft] = useState(TIME)
  const [timerOn, setTimerOn] = useState(true)
  const [answer, setAnswer] = useState('')
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'bad'; text: string } | null>(null)
  const [phase, setPhase] = useState<'play' | 'solved'>('play')
  const drag = useRef<{ a: number; r: number } | null>(null)
  const svg = useRef<SVGSVGElement>(null)
  const heading = useRef<HTMLParagraphElement>(null)

  const S = t.stages[stage]
  const isLog = !!S.log
  const cipher = useMemo(() => (isLog ? '' : encrypt(S.plain, S.shift)), [S, isLog])
  const shift = mod(Math.round(rot / STEP), N)

  // ÉCHO knows which puzzle the visitor is on (vault-1 … vault-3), so its hints match
  useEffect(() => {
    useMuseumStore.getState().setActivity('vault', IDS[stage])
  }, [stage])

  const outOfTime = left <= 0
  // countdown (only while playing and the timer is on)
  useEffect(() => {
    if (phase !== 'play' || !timerOn || outOfTime) return
    const id = window.setInterval(() => setLeft((l) => l - 1), 1000)
    return () => window.clearInterval(id)
  }, [phase, timerOn, outOfTime])
  // out of time: the capsule is sealed until the visitor retries (or uses the pass below)
  const over = phase === 'play' && timerOn && outOfTime
  const locked = phase !== 'play' || over

  const penalty = (sec: number) => timerOn && setLeft((l) => l - sec)

  const turn = (steps: number) => {
    setRot((r) => Math.round(r / STEP) * STEP + steps * STEP)
    sfx.tick()
  }

  const angle = (e: React.PointerEvent) => {
    const b = svg.current!.getBoundingClientRect()
    return (Math.atan2(e.clientY - (b.top + b.height / 2), e.clientX - (b.left + b.width / 2)) * 180) / Math.PI
  }
  const endDrag = () => {
    if (!drag.current) return
    drag.current = null
    setDragging(false)
    setRot((r) => Math.round(r / STEP) * STEP)
  }

  const askHint = () => {
    if (stageHints >= S.hints.length) return
    setStageHints((n) => n + 1)
    setHintsUsed((n) => n + 1)
    penalty(HINT_COST)
    sfx.chip()
  }

  const check = () => {
    if (locked) return
    const v = norm(answer)
    if (!v) return
    if (S.answers.some((a) => norm(a) === v)) {
      echoSolved(IDS[stage])
      if (stage < t.stages.length - 1) {
        setStage(stage + 1)
        setRot(0)
        setDecoded({})
        setStageHints(0)
        setAnswer('')
        setFeedback({ kind: 'ok', text: t.next(stage + 2) })
        sfx.good()
        heading.current?.focus()
      } else {
        setFeedback({ kind: 'ok', text: t.solved })
        setPhase('solved')
        sfx.win()
      }
    } else {
      echoWrongAnswer(IDS[stage])
      penalty(WRONG_COST)
      setFeedback({ kind: 'bad', text: timerOn ? t.wrong : t.wrongFree })
      sfx.bad()
    }
  }

  const retry = () => {
    setStage(0)
    setRot(0)
    setDecoded({})
    setStageHints(0)
    setHintsUsed(0)
    setLeft(TIME)
    setAnswer('')
    setFeedback(null)
    setPhase('play')
  }

  const words = cipher.split(' ')
  const ring = (r: number) =>
    ALPHABET.map((c, i) => (
      <text key={c} transform={`rotate(${i * STEP}) translate(0,${-r}) rotate(${-i * STEP})`}>
        {c}
      </text>
    ))

  if (phase === 'solved') {
    return (
      <section aria-label={t.title} className="mt-4 rounded-2xl border border-emerald-300/50 bg-emerald-400/10 p-4 text-left">
        <p role="status" className="font-display text-lg font-bold text-emerald-200">
          ✅ {t.solved}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-slate-100">{t.lesson}</p>
        <button
          type="button"
          data-primary
          onClick={onSolve}
          className="mt-4 w-full rounded-full bg-memory px-6 py-2.5 font-bold text-night hover:bg-white focus-visible:ring-4 focus-visible:ring-amber-200 focus-visible:outline-none"
        >
          {replay ? t.replayDone : `🔓 ${t.open}`}
        </button>
      </section>
    )
  }

  return (
    <section aria-label={`${t.title} — ${t.mission}`} className="mt-4 rounded-2xl border border-white/20 bg-white/[0.04] p-4 text-left">
      <div className="flex items-center justify-between gap-3">
        <p data-primary tabIndex={-1} className="font-display text-base font-bold text-white outline-none">
          🕰️ {t.mission}
        </p>
        <span
          role="timer"
          aria-label={`${t.clock} : ${timerOn ? clockText(left) : '∞'}`}
          className={`font-mono text-lg font-bold tabular-nums ${timerOn && left < 60 ? 'text-rose-300' : 'text-white'}`}
        >
          {timerOn ? clockText(left) : '∞'}
        </span>
      </div>
      <p className="mt-1 text-sm text-slate-200">{t.intro}</p>

      <div className="mt-3 flex items-center gap-2" aria-hidden="true">
        {IDS.map((id, i) => (
          <span key={id} className={`h-2 flex-1 rounded-full ${i < stage ? 'bg-emerald-300' : i === stage ? 'bg-future' : 'bg-white/20'}`} />
        ))}
      </div>
      <p ref={heading} tabIndex={-1} className="mt-2 text-xs font-semibold tracking-widest text-future uppercase outline-none">
        {t.puzzle(stage + 1, t.stages.length)} · {S.category} · {S.title}
      </p>

      {isLog ? (
        <div className="mt-2 rounded-xl border border-white/20 p-3">
          <p className="mb-2 text-xs tracking-wider text-slate-300 uppercase">{t.logLabel}</p>
          <ul aria-label={t.logAria} className="overflow-x-auto rounded-lg bg-black/40 p-2 font-mono text-[10px] leading-relaxed text-emerald-200 sm:text-[11px]">
            {S.log!.map((line) => (
              <li key={line} className="whitespace-pre">
                {line}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs tracking-wider text-slate-300 uppercase">{t.question}</p>
          <p className="mt-1 text-sm font-semibold text-white">{S.plain}</p>
        </div>
      ) : (
        <>
          <div className="mt-2 rounded-xl border border-white/20 p-3">
            <p className="mb-2 text-xs tracking-wider text-slate-300 uppercase">{t.encrypted}</p>
            <ul className="flex flex-wrap gap-2 font-mono">
              {words.map((w, i) => (
                <li key={`${stage}-${i}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setDecoded((d) => ({ ...d, [i]: decryptWord(w, shift) }))
                      sfx.tick()
                    }}
                    aria-label={`${w.split('').join(' ')}${decoded[i] ? ` → ${decoded[i].split('').join(' ')}` : ''}`}
                    className="flex min-w-10 flex-col items-center rounded-lg border border-white/30 px-2.5 py-1 text-white hover:border-future focus-visible:ring-4 focus-visible:ring-amber-200 focus-visible:outline-none"
                  >
                    <b className="text-lg tracking-[0.12em]">{w}</b>
                    <i className="min-h-6 text-base font-bold tracking-[0.12em] text-future not-italic" aria-hidden="true">
                      {decoded[i] ?? '·'.repeat(w.length)}
                    </i>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div
            role="slider"
            tabIndex={0}
            aria-label={t.wheelLabel}
            aria-valuemin={0}
            aria-valuemax={N - 1}
            aria-valuenow={shift}
            aria-valuetext={`${t.shift} ${shift}`}
            onKeyDown={(e) => {
              const dir = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0
              if (!dir) return
              e.preventDefault()
              turn(dir)
            }}
            className="mx-auto mt-3 w-full max-w-72 rounded-full focus-visible:ring-4 focus-visible:ring-amber-200 focus-visible:outline-none"
          >
            <svg
              ref={svg}
              viewBox="-180 -180 360 360"
              aria-hidden="true"
              className={`block w-full touch-none select-none ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
              onPointerDown={(e) => {
                drag.current = { a: angle(e), r: rot }
                setDragging(true)
                e.currentTarget.setPointerCapture(e.pointerId)
              }}
              onPointerMove={(e) => {
                if (drag.current) setRot(drag.current.r + (angle(e) - drag.current.a))
              }}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
            >
              <g fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5">
                <circle r="172" />
                <circle r="132" />
                <circle r="92" />
              </g>
              <g fill="#e8ecf8" fontFamily="ui-monospace, Menlo, monospace" fontSize="15" textAnchor="middle" dominantBaseline="middle">
                {ring(152)}
              </g>
              <g
                fill="#7dd3fc"
                fontWeight="bold"
                fontFamily="ui-monospace, Menlo, monospace"
                fontSize="15"
                textAnchor="middle"
                dominantBaseline="middle"
                style={{ transform: `rotate(${rot}deg)`, transition: off || dragging ? 'none' : 'transform 0.15s ease-out' }}
              >
                {ring(112)}
              </g>
              <polygon points="-8,-178 8,-178 0,-164" fill="#7dd3fc" />
            </svg>
          </div>
          <div className="mt-2 flex items-center justify-center gap-3">
            <button type="button" onClick={() => turn(-1)} aria-label={t.left} className={btn}>
              ◀
            </button>
            <span className="text-sm text-white">
              {t.shift} : <b className="font-mono text-lg text-future">{shift}</b>
            </span>
            <button type="button" onClick={() => turn(1)} aria-label={t.right} className={btn}>
              ▶
            </button>
          </div>
        </>
      )}

      <div className="mt-3 rounded-xl border border-white/20 p-3">
        <p className="text-xs tracking-wider text-slate-300 uppercase">{t.hints(hintsUsed)}</p>
        <div aria-live="polite">
          {S.hints.slice(0, stageHints).map((h) => (
            <p key={h} className="mt-1 text-sm text-slate-100">
              💡 {h}
            </p>
          ))}
        </div>
        <button type="button" onClick={askHint} disabled={stageHints >= S.hints.length || locked} className={`${btn} mt-2`}>
          {t.hint}
        </button>
      </div>

      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          check()
        }}
      >
        <input
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder={t.answer}
          aria-label={t.answer}
          autoComplete="off"
          maxLength={24}
          disabled={locked}
          className="min-w-0 flex-1 rounded-lg border border-white/30 bg-ink px-3 py-2 tracking-widest text-white uppercase placeholder:text-slate-400 placeholder:normal-case"
        />
        <button type="submit" disabled={locked} className={btn}>
          {t.submit}
        </button>
      </form>
      <p role="status" className={`mt-2 min-h-6 text-sm ${feedback?.kind === 'ok' ? 'text-emerald-300' : 'text-rose-300'}`}>
        {feedback && `${feedback.kind === 'ok' ? '✅' : '❌'} ${feedback.text}`}
      </p>

      <label className="mt-1 flex items-center gap-2 text-sm text-slate-300">
        <input type="checkbox" checked={!timerOn} onChange={(e) => setTimerOn(!e.target.checked)} />
        {t.noTimer}
      </label>

      {over && (
        <div role="alert" className="mt-3 rounded-xl border border-rose-300/50 bg-rose-400/10 p-3 text-center">
          <p className="font-semibold text-rose-100">{t.over}</p>
          <button type="button" onClick={retry} className={`${btn} mt-2`}>
            {t.retry}
          </button>
        </div>
      )}
    </section>
  )
}
