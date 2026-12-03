import { useId, useMemo, useState } from 'react'
import { useT } from '../i18n'
import { goToExhibit } from '../lib/navigate'
import { searchExhibits } from '../lib/search'
import { useMuseumStore } from '../store/useMuseumStore'

/** Accessible search combobox: title, year and text, in the current language. */
export function SearchBox({ onPick, className = '' }: { onPick?: () => void; className?: string }) {
  const t = useT()
  const lang = useMuseumStore((s) => s.language)
  const donated = useMuseumStore((s) => s.donated)
  const uid = useId()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  const results = useMemo(() => searchExhibits(q, lang, donated), [q, lang, donated])
  const showList = open && q.trim().length > 0

  const pick = (id: string) => {
    goToExhibit(id)
    setQ('')
    setOpen(false)
    onPick?.()
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      e.stopPropagation()
      setOpen(true)
      if (results.length) setActive((i) => (i + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length)
    } else if (e.key === 'Enter' && showList && results[active]) {
      e.preventDefault()
      pick(results[active].id)
    } else if (e.key === 'Escape' && (q || open)) {
      e.preventDefault()
      e.stopPropagation()
      setQ('')
      setOpen(false)
    }
  }

  return (
    <div className={`relative ${className}`}>
      <label htmlFor={`${uid}-input`} className="sr-only">
        {t.searchLabel}
      </label>
      <div className="flex items-center gap-2 rounded-full border border-white/30 bg-night/70 px-3 py-1.5 focus-within:border-future">
        <span aria-hidden="true">🔍</span>
        <input
          id={`${uid}-input`}
          type="search"
          role="combobox"
          aria-expanded={showList}
          aria-controls={`${uid}-list`}
          aria-autocomplete="list"
          aria-activedescendant={showList && results[active] ? `${uid}-opt-${active}` : undefined}
          autoComplete="off"
          placeholder={t.searchPlaceholder}
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setOpen(true)
            setActive(0)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          className="w-full min-w-0 bg-transparent text-sm text-white placeholder:text-slate-400 focus:outline-none"
        />
      </div>

      <ul
        id={`${uid}-list`}
        role="listbox"
        aria-label={t.searchLabel}
        hidden={!showList || results.length === 0}
        className="absolute top-full right-0 left-0 z-50 mt-2 max-h-72 overflow-y-auto rounded-xl border border-white/20 bg-night/98 p-1 shadow-2xl"
      >
        {results.map((e, i) => (
          <li
            key={e.id}
            id={`${uid}-opt-${i}`}
            role="option"
            aria-selected={i === active}
            // mousedown (not click) so the input keeps focus until the pick
            onMouseDown={(ev) => {
              ev.preventDefault()
              pick(e.id)
            }}
            onMouseEnter={() => setActive(i)}
            className={`flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm ${
              i === active ? 'bg-white/15 text-white' : 'text-slate-200'
            }`}
          >
            <span aria-hidden="true">{e.icon}</span>
            <span className="min-w-0 flex-1 truncate">{e.title[lang]}</span>
            <span className="text-xs text-slate-400">{e.year}</span>
          </li>
        ))}
      </ul>
      {showList && results.length === 0 && (
        <p className="absolute top-full right-0 left-0 z-50 mt-2 rounded-xl border border-white/20 bg-night px-3 py-2 text-sm text-slate-300">
          {t.searchNone}
        </p>
      )}
      <p role="status" className="sr-only">
        {showList ? (results.length ? t.searchCount(results.length) : t.searchNone) : ''}
      </p>
    </div>
  )
}
