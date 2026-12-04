/*
 * ÉCHO, the museum's AI companion.
 *   GET  /api/echo  → { enabled, provider, model, limits }   (public facts for the "How does ÉCHO work?" page)
 *   POST /api/echo  { lang, intent, messages, progress, allowSpoilers } → EchoResponse
 * No key in the browser: the model is called from here. Without a key (or if it fails) the
 * rule-based mode answers, so the website never depends on the AI.
 */
import { answer, sanitizeRequest } from './_lib/echoCore.js'
import { llmInfo } from './_lib/llm.js'
import { json, limited } from './_lib/profiles.js'

export async function GET(): Promise<Response> {
  return json({
    ...llmInfo(),
    limits: { maxQuestionChars: 300, historyMessages: 10, aiCallsPerQuestion: 1, perMinutePerVisitor: 20 },
  })
}

export async function POST(request: Request): Promise<Response> {
  if (limited(request, 20)) return json({ error: 'rate_limited' }, 429)
  if (Number(request.headers.get('content-length') ?? 0) > 20_000) return json({ error: 'too_large' }, 413)
  const body = await request.json().catch(() => null)
  const req = sanitizeRequest(body)
  if (!req) return json({ error: 'bad_request' }, 400)
  return json(await answer(req))
}
