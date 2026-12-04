/*
 * The hall shows six years only: three past inventions, each facing the future it led to
 * across the "2026 — you are here" line. Everything else stays in the data, out of the visit.
 */
export const HALL_PAIRS: { past: string; future: string }[] = [
  { past: 'p2007-iphone', future: 'f2037-default' },
  { past: 'p2016-alphago', future: 'f2033-mind' },
  { past: 'p2020-alphafold', future: 'f2045-quiet' },
]

export const HALL_IDS = HALL_PAIRS.flatMap((p) => [p.past, p.future])
export const inHall = (id: string) => HALL_IDS.includes(id)
