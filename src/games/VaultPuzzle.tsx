/*
 * Challenge: CYBER ESCAPE — « Cyber Escape Challenge » (the vault's mission, 3 puzzles).
 *   vault-1  Cryptography      « Le ticket de 2046 »: a Caesar-ciphered ticket, shift 20 (2026 → 2046), answer MNEMOSYNE.
 *   vault-2  Digital forensics « Les traces de l'intrus » (src/games/VaultLogs.tsx): find the intruder's IP in the
 *                              access log, decode the Base64 token in its user-agent → login "admin".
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
import { VaultLogs } from './VaultLogs'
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
  /** shown as the 2046 museum ticket */
  ticket?: boolean
  /** the log-hunt puzzle, rendered by <VaultLogs> (it has its own steps, hints and answers) */
  trace?: boolean
  log?: string[]
}

const LOG_FR = [
  'DATE       ACTION  UTILISATEUR   ORIGINE   RÉSULTAT',
  '2046-03-21 ACCES   l-oubli       -         REFUSÉ',
  '2046-03-21 ACCES   l-oubli       -         REFUSÉ',
  '2046-03-21 LECTURE guide-echo    -         OK',
  '2046-03-21 VERROU  voyageur-2046 interieur OK',
  '2046-03-22 ACCES   l-oubli       -         REFUSÉ',
  '2026-03-22 VERROU  admin         exterieur ECHEC',
]
const LOG_EN = [
  'DATE       ACTION  USER          ORIGIN    RESULT',
  '2046-03-21 ACCESS  l-oubli       -         DENIED',
  '2046-03-21 ACCESS  l-oubli       -         DENIED',
  '2046-03-21 READ    guide-echo    -         OK',
  '2046-03-21 LOCK    voyageur-2046 inside    OK',
  '2046-03-22 ACCESS  l-oubli       -         DENIED',
  '2026-03-22 LOCK    admin         outside   FAILED',
]

const TEXT = {
  fr: {
    title: 'Cyber Escape Challenge',
    mission: 'Opération Mnémosyne',
    intro:
      'L’Oubli n’est pas un oubli naturel : c’est un intrus qui a forcé les archives du musée et verrouillé le coffre qui garde tes souvenirs. Remonte sa piste, reprends l’accès, puis enferme-le dehors.',
    rings: 'Anneaux du coffre',
    museum: 'MUSÉE DES FUTURS OUBLIÉS',
    admit: 'ENTRÉE · 1 PERSONNE',
    found: 'Trouvé dans ta poche · message imprimé au dos',
    ticketHint: 'Décale du nombre d’années que tu as traversées.',
    live: 'Décodage en direct',
    puzzle: (n: number, total: number) => `Épreuve ${n} sur ${total}`,
    encrypted: 'Message chiffré',
    logLabel: 'Journal d’accès du coffre (logs)',
    logAria: 'Journal d’accès du coffre, une ligne par événement',
    question: 'Question',
    wheelLabel: 'Roue de chiffrement : tourne l’anneau intérieur avec ◀ ▶ ou les flèches du clavier',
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
        title: 'Le ticket de 2046',
        plain: 'LE MOT DE PASSE EST MNEMOSYNE',
        answers: ['MNEMOSYNE'],
        shift: 20, // years travelled: 2026 → 2046
        ticket: true,
        hints: [
          'Le ticket est chiffré par décalage : chaque lettre a été avancée du même nombre de places dans l’alphabet. La roue permet de revenir en arrière.',
          'Ton voyage va de 2026 à 2046. Combien d’années as-tu traversées ?',
          'Mets la roue sur 20 : le message devient lisible. Le mot de passe est son dernier mot.',
        ],
      },
      {
        category: 'Criminalistique numérique',
        title: 'Les traces de l’intrus',
        plain: '',
        answers: [],
        shift: 0,
        trace: true,
        hints: ['', '', ''],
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
    mission: 'Operation Mnemosyne',
    intro:
      'The Forgetting is not natural forgetting: it is an intruder that broke into the museum’s archive and locked the vault holding your memories. Trace it, regain access, then lock it out.',
    rings: 'Vault rings',
    museum: 'MUSEUM OF FORGOTTEN FUTURES',
    admit: 'ADMIT ONE',
    found: 'Found in your pocket · message printed on the back',
    ticketHint: 'Shift by the number of years you travelled.',
    live: 'Live decoding',
    puzzle: (n: number, total: number) => `Puzzle ${n} of ${total}`,
    encrypted: 'Encrypted message',
    logLabel: 'Vault access log',
    logAria: 'Vault access log, one line per event',
    question: 'Question',
    wheelLabel: 'Cipher wheel: turn the inner ring with ◀ ▶ or the keyboard arrows',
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
        title: 'The 2046 ticket',
        plain: 'THE PASSWORD IS MNEMOSYNE',
        answers: ['MNEMOSYNE'],
        shift: 20, // years travelled: 2026 → 2046
        ticket: true,
        hints: [
          'The ticket uses a shift cipher: every letter was moved forward by the same number of places in the alphabet. The wheel lets you go back.',
          'Your trip went from 2026 to 2046. How many years did you travel?',
          'Set the wheel to 20: the message becomes readable. The password is its last word.',
        ],
      },
      {
        category: 'Digital forensics',
        title: 'The intruder’s traces',
        plain: '',
        answers: [],
        shift: 0,
        trace: true,
        hints: ['', '', ''],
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
const decode = (text: string, shift: number) => [...text].map((c) => shiftLetter(c, -shift)).join('')

const clockText = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`

const btn =
  'rounded-lg border border-white/30 bg-white/5 px-3 py-2 text-sm font-semibold text-white hover:bg-white/10 focus-visible:ring-4 focus-visible:ring-amber-200 focus-visible:outline-none disabled:opacity-50'

export function VaultPuzzle({ onSolve, lang, replay = false, onDone }: VaultPuzzleProps) {
  const t = TEXT[lang]
  const off = useMotionOff()
  const [stage, setStage] = useState(0)
  const [rot, setRot] = useState(0)
  const [dragging, setDragging] = useState(false)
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

  // solved but the dialog is closed before "Open the vault": the vault opens anyway (the work is never lost)
  const pending = useRef<(() => void) | null>(null)
  useEffect(() => {
    pending.current = phase === 'solved' && !replay ? onSolve : null
  })
  useEffect(() => () => pending.current?.(), [])
  const solve = () => {
    pending.current = null
    onSolve()
  }

  const S = t.stages[stage]
  const isLog = !!S.log
  const isTrace = !!S.trace
  const cipher = useMemo(() => (isLog || isTrace ? '' : encrypt(S.plain, S.shift)), [S, isLog, isTrace])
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

  /** the current puzzle is solved: next one, or the end */
  const advance = () => {
    echoSolved(IDS[stage])
    if (stage < t.stages.length - 1) {
      setStage(stage + 1)
      setRot(0)
      setStageHints(0)
      setAnswer('')
      setFeedback({ kind: 'ok', text: t.next(stage + 2) })
      sfx.good()
      heading.current?.focus()
    } else {
      setFeedback({ kind: 'ok', text: t.solved })
      setPhase('solved')
      onDone?.()
      sfx.win()
    }
  }

  const check = () => {
    if (locked) return
    const v = norm(answer)
    if (!v) return
    if (S.answers.some((a) => norm(a) === v)) {
      advance()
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
    setStageHints(0)
    setHintsUsed(0)
    setLeft(TIME)
    setAnswer('')
    setFeedback(null)
    setPhase('play')
  }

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
          onClick={solve}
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

      <div className="mt-3 flex items-center gap-2 text-xs text-slate-300">
        <span>{t.rings}</span>
        <span aria-hidden="true" className="flex gap-1.5">
          {IDS.map((id, i) => (
            <span key={id} className={`size-4 rounded-full border-2 ${i < stage ? 'border-amber-300 bg-amber-300 shadow-[0_0_8px_#fbbf24]' : i === stage ? 'border-future' : 'border-white/25'}`} />
          ))}
        </span>
        <b className="text-white">
          {stage}/{IDS.length}
        </b>
      </div>
      <p ref={heading} tabIndex={-1} className="mt-2 text-xs font-semibold tracking-widest text-future uppercase outline-none">
        {t.puzzle(stage + 1, t.stages.length)} · {S.category} · {S.title}
      </p>

      {isTrace ? (
        <VaultLogs
          lang={lang}
          locked={locked}
          onHint={() => {
            setHintsUsed((n) => n + 1)
            penalty(HINT_COST)
            sfx.chip()
          }}
          onWrong={() => {
            echoWrongAnswer(IDS[stage])
            penalty(WRONG_COST)
            sfx.bad()
          }}
          onSolved={advance}
        />
      ) : isLog ? (
        <div className="mt-2 rounded-xl border border-white/20 p-3">
          <p className="mb-2 text-xs tracking-wider text-slate-300 uppercase">{t.logLabel}</p>
          <ul aria-label={t.logAria} className="overflow-x-auto rounded-lg bg-black/40 p-2 font-mono text-[10px] leading-relaxed text-emerald-200 sm:text-[11px]">
            {S.log!.map((line, i) => (
              <li key={i} className="whitespace-pre">
                {line}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs tracking-wider text-slate-300 uppercase">{t.question}</p>
          <p className="mt-1 text-sm font-semibold text-white">{S.plain}</p>
        </div>
      ) : (
        <>
          {S.ticket ? (
            <div className="relative mx-auto mt-3 w-full max-w-md -rotate-1 rounded-lg border-2 border-dashed border-[#b08a3e] bg-[#f3e2b3] px-4 py-3 font-mono text-[#2a1d0a] shadow-lg">
              <div className="flex items-baseline justify-between text-[11px] font-bold tracking-wider">
                <span>{t.museum}</span>
                <b className="text-2xl tracking-widest text-[#7c2d12]">2046</b>
              </div>
              <p className="mt-0.5 mb-2 text-[10px] opacity-70">{t.found}</p>
              <p aria-label={t.encrypted} className="border-y border-[#b08a3e] py-2 text-base font-bold tracking-[0.14em] break-words">
                {cipher}
              </p>
              <div aria-hidden="true" className="mt-2 h-5 bg-[repeating-linear-gradient(90deg,#2a1d0a_0_2px,transparent_2px_4px,#2a1d0a_4px_5px,transparent_5px_9px)]" />
              <p className="mt-1.5 text-[11px] italic">
                {t.admit} · {t.ticketHint}
              </p>
            </div>
          ) : (
            <div className="mt-2 rounded-xl border border-white/20 p-3">
              <p className="mb-1 text-xs tracking-wider text-slate-300 uppercase">{t.encrypted}</p>
              <p className="font-mono text-lg font-bold tracking-[0.14em] break-words text-white">{cipher}</p>
            </div>
          )}

          <div
            role="slider"
            tabIndex={0}
            aria-label={t.wheelLabel}
            aria-valuemin={0}
            aria-valuemax={N - 1}
            aria-valuenow={shift}
            aria-valuetext={`${t.shift} ${shift} — ${decode(cipher, shift)}`}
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
          <div className="mt-3 rounded-xl border border-white/20 p-3">
            <p className="text-xs tracking-wider text-slate-300 uppercase">{t.live}</p>
            <p className="mt-1 min-h-12 font-mono text-base font-bold tracking-[0.14em] break-words text-future">{decode(cipher, shift)}</p>
          </div>
        </>
      )}

      {!isTrace && (
        <>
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
        </>
      )}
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
