/*
 * Terminal rendering helpers — presentation only, no museum data in here.
 * Everything is laid out in 80 columns (content wrapped at 78).
 */
export const WIDTH = 80
export const WRAP = 78

export interface Style {
  color: boolean
}

const CODES = {
  dim: '2',
  bold: '1',
  cyan: '36',
  yellow: '33',
  green: '32',
  red: '31',
  magenta: '35',
  grey: '90',
} as const
export type Tone = keyof typeof CODES

export const paint = (s: Style, tone: Tone, text: string): string =>
  s.color ? `\x1b[${CODES[tone]}m${text}\x1b[0m` : text

/** Visible length (ANSI sequences ignored, code points counted). */
export const vlen = (s: string): number => Array.from(s.replace(/\x1b\[[0-9;]*m/g, '')).length

/** Word-wrap plain text to `width` columns, with an optional indent. */
export function wrap(text: string, width = WRAP, indent = ''): string[] {
  const room = Math.max(10, width - indent.length)
  const out: string[] = []
  for (const para of text.split('\n')) {
    let line = ''
    for (const word of para.split(/[ \t\r\f\v]+/).filter(Boolean)) {
      if (line && Array.from(line).length + 1 + Array.from(word).length > room) {
        out.push(indent + line)
        line = word
      } else {
        line = line ? `${line} ${word}` : word
      }
    }
    out.push(indent + line)
  }
  return out
}

export const rule = (ch = '─', width = WIDTH): string => ch.repeat(width)

export const center = (text: string, width = WIDTH): string => {
  const pad = Math.max(0, Math.floor((width - vlen(text)) / 2))
  return ' '.repeat(pad) + text
}

/** Double-line box around lines (lines may contain ANSI colours). */
export function box(lines: string[], width = WIDTH): string[] {
  const inner = width - 4
  const top = `╔${'═'.repeat(width - 2)}╗`
  const bottom = `╚${'═'.repeat(width - 2)}╝`
  const body = lines.map((l) => `║ ${l}${' '.repeat(Math.max(0, inner - vlen(l)))} ║`)
  return [top, ...body, bottom]
}

/** A separator with a centred label: ═══ label ═══ */
export function divider(label: string, ch = '═', width = WIDTH): string {
  const text = ` ${label} `
  const left = Math.floor((width - vlen(text)) / 2)
  return ch.repeat(left) + text + ch.repeat(width - left - vlen(text))
}

/** Memory bar: ██████░░░░ 60% */
export function bar(value: number, size = 20): string {
  const v = Math.max(0, Math.min(100, Math.round(value)))
  const filled = Math.round((v / 100) * size)
  return '█'.repeat(filled) + '░'.repeat(size - filled)
}

/** Gradient line that fades from solid to dust: the whole museum in one row. */
export function fadeLine(s: Style, width = WIDTH): string {
  const glyphs = ['█', '▓', '▒', '░', '·']
  let out = ''
  for (let i = 0; i < width; i++) {
    const t = i / (width - 1)
    const g = glyphs[Math.min(glyphs.length - 1, Math.floor(t * glyphs.length))]
    out += paint(s, t < 0.5 ? 'cyan' : t < 0.75 ? 'magenta' : 'grey', g)
  }
  return out
}

/** Simple two-column table with fixed first column width. */
export function table(rows: [string, string][], first: number): string[] {
  const out: string[] = []
  for (const [a, b] of rows) {
    const lines = wrap(b, WRAP - first - 2)
    lines.forEach((l, i) => {
      out.push(`${i === 0 ? a : ''}`.padEnd(first + 2 + (vlen(a) - a.length)) + l)
    })
  }
  return out
}

export const BANNER = [
  '  __  __ _   _ ____  _____ _____   ____  _____ ____',
  ' |  \\/  | | | / ___|| ____| ____| |  _ \\| ____/ ___|',
  ' | |\\/| | | | \\___ \\|  _| |  _|   | | | |  _| \\___ \\',
  ' | |  | | |_| |___) | |___| |___  | |_| | |___ ___) |',
  ' |_|  |_|\\___/|____/|_____|_____| |____/|_____|____/',
]
