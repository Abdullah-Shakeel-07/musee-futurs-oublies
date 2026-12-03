import { useEffect, useId, useRef, useState } from 'react'
import { useT } from '../i18n'
import { clean, DONATION_LIMITS as L, submitDonation } from '../lib/donate'
import { useMuseumStore } from '../store/useMuseumStore'
import { useUiStore } from '../store/useUiStore'
import type { Room } from '../types'

const ROOMS: Room[] = ['health', 'space', 'planet', 'digital', 'society']
type Field = 'title' | 'year' | 'room' | 'description' | 'author'

const input =
  'w-full rounded-lg border bg-ink px-3 py-2 text-white placeholder:text-slate-400 aria-[invalid=true]:border-red-400 border-white/30'

/** Accessible modal form: labelled fields, validation messages, focus trap, Esc to close. */
export function DonateModal() {
  const open = useUiStore((s) => s.donateOpen)
  return open ? <Form /> : null
}

function Form() {
  const t = useT()
  const lang = useMuseumStore((s) => s.language)
  const setOpen = useUiStore((s) => s.setDonateOpen)
  const uid = useId()
  const id = (f: string) => `${uid}-${f}`

  const [values, setValues] = useState({ title: '', year: '', room: '', description: '', author: '' })
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({})
  const [submitted, setSubmitted] = useState(false)
  const dialog = useRef<HTMLDivElement>(null)

  const year = Number(values.year)
  const errors: Partial<Record<Field, string>> = {}
  const title = clean(values.title)
  if (title.length < L.titleMin || title.length > L.titleMax) errors.title = t.eTitle
  if (!/^\d{4}$/.test(values.year.trim()) || year < L.yearMin || year > L.yearMax) errors.year = t.eYear
  if (!ROOMS.includes(values.room as Room)) errors.room = t.eRoom
  const desc = clean(values.description)
  if (desc.length < L.descMin || desc.length > L.descMax) errors.description = t.eDesc
  if (clean(values.author).length > L.authorMax) errors.author = t.eAuthor
  const errorFields = Object.keys(errors) as Field[]
  const show = (f: Field) => (submitted || touched[f]) && errors[f]

  const close = () => setOpen(false)

  // Focus the first field, give focus back on close
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    dialog.current?.querySelector<HTMLElement>('input')?.focus()
    return () => previous?.focus?.()
  }, [])

  // Esc closes; Tab stays inside the dialog
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        close()
      } else if (e.key === 'Tab' && dialog.current) {
        const items = [
          ...dialog.current.querySelectorAll<HTMLElement>(
            'input, select, textarea, button:not([disabled])',
          ),
        ]
        if (!items.length) return
        const first = items[0]
        const last = items[items.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const set = (f: Field) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [f]: e.target.value }))
  const blur = (f: Field) => () => setTouched((x) => ({ ...x, [f]: true }))

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    if (errorFields.length) {
      dialog.current?.querySelector<HTMLElement>(`[name="${errorFields[0]}"]`)?.focus()
      return
    }
    submitDonation({ title, year, room: values.room as Room, description: desc, author: values.author })
  }

  const field = (f: Field, label: string, control: React.ReactNode, hint?: string) => (
    <div>
      <label htmlFor={id(f)} className="mb-1 block text-sm font-semibold text-white">
        {label}
      </label>
      {control}
      {hint && (
        <p id={id(`${f}-hint`)} className="mt-1 text-xs text-slate-300">
          {hint}
        </p>
      )}
      {show(f) && (
        <p id={id(`${f}-err`)} className="mt-1 text-sm text-red-300">
          ⚠ {errors[f]}
        </p>
      )}
    </div>
  )
  const aria = (f: Field) => ({
    id: id(f),
    name: f,
    'aria-invalid': show(f) ? true : undefined,
    'aria-describedby': [show(f) ? id(`${f}-err`) : '', id(`${f}-hint`)].filter(Boolean).join(' ') || undefined,
    onBlur: blur(f),
  })

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center overflow-y-auto bg-black/75 p-3 sm:items-center"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id('heading')}
        className="my-auto w-full max-w-lg rounded-2xl border border-white/20 bg-night p-5 shadow-2xl"
      >
        <h2 id={id('heading')} className="text-2xl font-bold text-white">
          🎁 {t.donateTitle}
        </h2>
        <p className="mt-2 text-sm text-slate-300">{t.donateIntro}</p>

        <form noValidate onSubmit={onSubmit} className="mt-4 flex flex-col gap-4">
          {submitted && errorFields.length > 0 && (
            <p role="alert" className="rounded-lg border border-red-400/60 bg-red-950/50 px-3 py-2 text-sm text-red-200">
              {t.errorSummary(errorFields.length)}
            </p>
          )}

          {field(
            'title',
            t.fTitle,
            <input
              {...aria('title')}
              type="text"
              maxLength={L.titleMax + 20}
              autoComplete="off"
              value={values.title}
              onChange={set('title')}
              className={input}
            />,
          )}
          {field(
            'year',
            t.fYear,
            <input
              {...aria('year')}
              type="number"
              inputMode="numeric"
              min={L.yearMin}
              max={L.yearMax}
              value={values.year}
              onChange={set('year')}
              className={input}
            />,
          )}
          {field(
            'room',
            t.fRoom,
            <select {...aria('room')} value={values.room} onChange={set('room')} className={input}>
              <option value="">{t.fRoomPlaceholder}</option>
              {ROOMS.map((r) => (
                <option key={r} value={r}>
                  {t.rooms[r]}
                </option>
              ))}
            </select>,
          )}
          {field(
            'description',
            t.fDesc,
            <textarea
              {...aria('description')}
              rows={4}
              maxLength={L.descMax}
              value={values.description}
              onChange={set('description')}
              className={input}
            />,
            t.counter(values.description.length, L.descMax),
          )}
          {field(
            'author',
            t.fAuthor,
            <input
              {...aria('author')}
              type="text"
              maxLength={L.authorMax + 10}
              autoComplete="name"
              value={values.author}
              onChange={set('author')}
              className={input}
            />,
          )}

          <div className="mt-1 flex flex-wrap justify-end gap-2" lang={lang}>
            <button
              type="button"
              onClick={close}
              className="rounded-full border border-white/30 px-5 py-2 font-medium text-white hover:bg-white/10"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="rounded-full bg-memory px-5 py-2 font-semibold text-night hover:bg-white"
            >
              {t.submitDonation}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
