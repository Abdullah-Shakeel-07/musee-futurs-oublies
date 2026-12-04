/*
 * POST /api/fakes  { lang, count } → { fakes: [{ id, year, room, icon, title, text, isFake, tell }], aiUsed }
 * Feeds the All in sur l'expérience utilisateur's "Real or invented?" game: the model invents plausible but FALSE
 * museum exhibits and explains why they are fake (the "tell"). The result is strictly validated.
 * Without a key / on failure: 503, and the website uses its 8 built-in fakes.
 */
import type { FakeExhibit } from '../src/lib/contracts.js'
import type { Room } from '../src/types.js'
import { callLlm, parseJson } from './_lib/llm.js'
import { json, limited } from './_lib/profiles.js'

const ROOMS: Room[] = ['health', 'space', 'planet', 'digital', 'society']

const system = (lang: 'fr' | 'en', count: number) => `You write teaching material about spotting AI-generated misinformation, for a museum website about real inventions of 2006-2025.
Invent ${count} FALSE but plausible "museum exhibits" (events that never happened). Each one must:
- be harmless and kind: no real people, no real companies, no politics, no violence, nothing offensive;
- sound like a real exhibit: a precise year (2006-2025), a title (max 60 chars) and a text of 1-2 sentences (max 220 chars);
- contain at least one classic red flag (impossible claim, absolute words like "100%" or "forever", no named source, suspiciously round numbers);
- come with a "tell": 1-2 sentences explaining why it is invented, in a friendly teaching tone (max 220 chars).
Write everything in ${lang === 'fr' ? 'French' : 'English'}. "room" is one of: ${ROOMS.join(', ')}. "icon" is a single emoji.
Return ONLY JSON: {"fakes":[{"year":number,"room":string,"icon":string,"title":string,"text":string,"tell":string}]}`

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max) : '')
const isEmoji = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 8 && /\p{Extended_Pictographic}/u.test(v)

export async function POST(request: Request): Promise<Response> {
  if (limited(request, 12)) return json({ error: 'rate_limited' }, 429)
  const body = (await request.json().catch(() => null)) as { lang?: unknown; count?: unknown } | null
  const lang = body?.lang === 'en' ? 'en' : 'fr'
  const count = Math.max(1, Math.min(5, Math.floor(Number(body?.count) || 3)))

  const raw = await callLlm({ system: system(lang, count), user: `Generate ${count} fake exhibits now.`, maxTokens: 900, timeoutMs: 15_000 })
  const data = parseJson<{ fakes?: unknown }>(raw)
  const items = Array.isArray(data?.fakes) ? data.fakes : []
  const fakes: FakeExhibit[] = []
  for (const it of items as Record<string, unknown>[]) {
    const year = Math.floor(Number(it?.year))
    const title = clean(it?.title, 80)
    const text = clean(it?.text, 260)
    const tell = clean(it?.tell, 260)
    if (!title || !text || !tell || !(year >= 2006 && year <= 2025)) continue
    fakes.push({
      id: `ai-${Date.now().toString(36)}-${fakes.length}`,
      year,
      room: ROOMS.includes(it.room as Room) ? (it.room as Room) : 'digital',
      icon: isEmoji(it.icon) ? it.icon : '❓',
      title,
      text,
      isFake: true,
      tell,
    })
    if (fakes.length >= count) break
  }
  if (!fakes.length) return json({ error: 'unavailable' }, 503) // the website falls back to its local fakes
  return json({ fakes, aiUsed: true })
}
