/*
 * Client of the ÉCHO backend (POST /api/echo). If the API is missing or fails (404, network,
 * bad JSON, timeout), the local offline mode answers instead, so the UI always works.
 */
import { getProgressContext } from '../store/useMuseumStore'
import type { Lang } from '../types'
import type { EchoConfidence, EchoIntent, EchoMessage, EchoResponse } from './contracts'
import { hintTarget, localEcho, scrubSources } from './echoFallback'

const ENDPOINT = '/api/echo'
const TIMEOUT_MS = 12_000
const CONFIDENCES: EchoConfidence[] = ['high', 'medium', 'low']

function normalise(data: unknown, intent: EchoIntent): EchoResponse | null {
  if (!data || typeof data !== 'object') return null
  const d = data as Partial<EchoResponse>
  if (typeof d.answer !== 'string' || !d.answer.trim()) return null
  return {
    answer: d.answer,
    intent: d.intent ?? intent,
    confidence: d.confidence && CONFIDENCES.includes(d.confidence) ? d.confidence : 'medium',
    sources: Array.isArray(d.sources) ? d.sources : [],
    outOfScope: !!d.outOfScope,
    spoilerWithheld: !!d.spoilerWithheld,
    aiUsed: !!d.aiUsed,
    aiCalls: typeof d.aiCalls === 'number' ? d.aiCalls : 0,
    hintLevel: typeof d.hintLevel === 'number' ? d.hintLevel : undefined,
  }
}

export interface AskOptions {
  lang: Lang
  intent: EchoIntent
  /** The conversation so far, including the new question */
  messages: EchoMessage[]
  allowSpoilers?: boolean
}

export async function askEcho({ lang, intent, messages, allowSpoilers = false }: AskOptions): Promise<EchoResponse> {
  const progress = getProgressContext()
  if (intent === 'hint' && !progress.currentPuzzleId) progress.currentPuzzleId = hintTarget(progress) ?? undefined
  const req = { lang, intent, messages: messages.slice(-10), progress, allowSpoilers }

  const ctrl = new AbortController()
  const timer = window.setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
      signal: ctrl.signal,
    })
    if (!res.ok) throw new Error(String(res.status))
    const out = normalise(await res.json(), intent)
    if (!out) throw new Error('bad payload')
    return scrubSources(out, progress.fragmentsFound) // never show a fragment the visitor has not found
  } catch {
    return localEcho(req) // degraded mode
  } finally {
    window.clearTimeout(timer)
  }
}
