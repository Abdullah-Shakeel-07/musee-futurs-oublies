/** Deterministic hash in [0, 1) so a title always glitches the same way. */
function hash(str: string): number {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return ((h >>> 0) % 10000) / 10000
}

/** Replaces letters by ▒ — the lower the memory, the more letters vanish. */
export function glitch(title: string, memory: number, seed: string): string {
  const threshold = (1 - memory / 100) * 0.55
  return Array.from(title)
    .map((ch, i) =>
      /\p{L}/u.test(ch) && hash(`${seed}:${i}`) < threshold ? '▒' : ch,
    )
    .join('')
}
