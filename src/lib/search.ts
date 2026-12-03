import { EXHIBITS } from '../data/exhibits'
import type { Exhibit, Lang } from '../types'

const fold = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Title, year and text search in the current language (accent- and case-insensitive). */
export function searchExhibits(query: string, lang: Lang, donated: Exhibit[], limit = 8): Exhibit[] {
  const tokens = fold(query).split(/\s+/).filter(Boolean)
  if (!tokens.length) return []
  const scored: { e: Exhibit; score: number }[] = []
  for (const e of [...EXHIBITS, ...donated]) {
    const title = fold(e.title[lang])
    const text = fold(e.text[lang])
    const year = String(e.year)
    let score = 0
    let ok = true
    for (const t of tokens) {
      if (title.includes(t)) score += 3
      else if (year.includes(t)) score += 2
      else if (text.includes(t)) score += 1
      else {
        ok = false
        break
      }
    }
    if (ok) scored.push({ e, score })
  }
  return scored
    .sort((a, b) => b.score - a.score || a.e.year - b.e.year)
    .slice(0, limit)
    .map((x) => x.e)
}
