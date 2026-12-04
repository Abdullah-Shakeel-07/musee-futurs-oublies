/*
 * TEMPORARY API contract for ÉCHO (POST /api/echo).
 * The real file is `src/shared/contracts.ts`; same shapes, so switching is a one-line change
 * in `src/lib/contracts.ts`.
 */
import type { Lang, ProgressContext, Room } from '../types.js'

export type EchoIntent = 'hint' | 'recap' | 'next' | 'explain' | 'chat'
export type EchoConfidence = 'high' | 'medium' | 'low'

export interface EchoMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface EchoRequest {
  lang: Lang
  intent: EchoIntent
  /** Last 10 messages */
  messages: EchoMessage[]
  progress: ProgressContext
  allowSpoilers: boolean
}

/** Where an answer comes from: a fragment (opens in the Journal), a hint, a rule… */
export interface EchoSource {
  kind: 'fragment' | 'hint' | 'rule'
  id: string
  title: string
}

export interface EchoResponse {
  answer: string
  intent: EchoIntent
  confidence: EchoConfidence
  sources: EchoSource[]
  outOfScope: boolean
  spoilerWithheld: boolean
  /** true when a language model wrote the answer */
  aiUsed: boolean
  aiCalls: number
  /** For "hint": the level that was given (1–3) */
  hintLevel?: number
}

/** POST /api/fakes — AI-invented "exhibits" mixed with real ones in the Salon's "Real or invented?" */
export interface FakesRequest {
  lang: Lang
  count: number
}

export interface FakeExhibit {
  id: string
  year: number
  room: Room
  icon: string
  title: string
  text: string
  isFake: boolean
  /** Why it is fake (shown after the bet) */
  tell: string
}

export interface FakesResponse {
  fakes: FakeExhibit[]
  aiUsed: boolean
}
