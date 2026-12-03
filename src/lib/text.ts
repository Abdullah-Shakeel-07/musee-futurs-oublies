/**
 * The 3D text uses the bundled Latin Inter font. Anything outside it (emoji,
 * other scripts) would make troika download a fallback font from a CDN, so
 * visitor-written titles are reduced to Latin characters and shortened.
 */
export function forTroika(text: string, max = 60): string {
  const safe = Array.from(text)
    .map((ch) => (/[ -~ -ɏ‐-‧€™]/.test(ch) ? ch : '•'))
    .join('')
  return safe.length > max ? `${safe.slice(0, max - 1).trimEnd()}…` : safe
}
