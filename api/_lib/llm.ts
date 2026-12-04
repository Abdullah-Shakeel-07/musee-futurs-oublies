/*
 * One small door to a language model, used by api/echo.ts and api/fakes.ts.
 * API keys only ever live in server environment variables (never in the browser bundle).
 *
 *   ANTHROPIC_API_KEY  [ANTHROPIC_MODEL]                     → Anthropic Messages API
 *   OPENAI_API_KEY     [OPENAI_MODEL] [OPENAI_BASE_URL]      → any OpenAI-compatible API
 *   AZURE_OPENAI_ENDPOINT + AZURE_OPENAI_KEY + AZURE_OPENAI_DEPLOYMENT  → Azure OpenAI
 *   ECHO_PROVIDER=anthropic|openai|azure   (optional: force one when several are set)
 *   ECHO_MAX_CALLS_PER_HOUR (default 300)  → global budget; beyond it the app runs without AI
 *
 * With no key, `callLlm` returns null and the callers use their rule-based mode.
 */
export type Provider = 'anthropic' | 'openai' | 'azure'

const env = (k: string) => process.env[k]?.trim() || undefined

function pick(): Provider | null {
  const forced = env('ECHO_PROVIDER') as Provider | undefined
  const has: Record<Provider, boolean> = {
    anthropic: !!env('ANTHROPIC_API_KEY'),
    openai: !!env('OPENAI_API_KEY'),
    azure: !!(env('AZURE_OPENAI_ENDPOINT') && env('AZURE_OPENAI_KEY') && env('AZURE_OPENAI_DEPLOYMENT')),
  }
  if (forced && has[forced]) return forced
  return (['anthropic', 'openai', 'azure'] as Provider[]).find((p) => has[p]) ?? null
}

const modelOf = (p: Provider) =>
  p === 'anthropic'
    ? env('ANTHROPIC_MODEL') ?? 'claude-haiku-5-5'
    : p === 'openai'
      ? env('OPENAI_MODEL') ?? 'gpt-4o-mini'
      : env('AZURE_OPENAI_DEPLOYMENT')!

/** What the public "How does ÉCHO work?" page may show (no secrets). */
export function llmInfo() {
  const provider = pick()
  return { enabled: provider !== null, provider, model: provider ? modelOf(provider) : null }
}

// Global budget per function instance (sobriety + cost control)
const calls: number[] = []
function budgetLeft(): boolean {
  const max = Number(env('ECHO_MAX_CALLS_PER_HOUR') ?? 300)
  const now = Date.now()
  while (calls.length && now - calls[0] > 3_600_000) calls.shift()
  return calls.length < max
}

export interface LlmOptions {
  system: string
  user: string
  maxTokens?: number
  timeoutMs?: number
}

/** Server-side log only (no key, no visitor text): why the model was not used. */
function fail(provider: Provider, status: number, body: string): null {
  console.error(`[llm] ${provider} HTTP ${status}: ${body.slice(0, 200)}`)
  return null
}

/** Returns the model's text, or null (no key, budget spent, timeout, API error). Never throws. */
export async function callLlm({ system, user, maxTokens = 350, timeoutMs = 12_000 }: LlmOptions): Promise<string | null> {
  const provider = pick()
  if (!provider || !budgetLeft()) return null
  calls.push(Date.now())
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    if (provider === 'anthropic') {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'content-type': 'application/json', 'x-api-key': env('ANTHROPIC_API_KEY')!, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({ model: modelOf(provider), max_tokens: maxTokens, system, messages: [{ role: 'user', content: user }] }),
      })
      if (!res.ok) return fail(provider, res.status, await res.text())
      const data = (await res.json()) as { content?: { type: string; text?: string }[] }
      return data.content?.find((c) => c.type === 'text')?.text ?? null
    }
    const azure = provider === 'azure'
    const url = azure
      ? `${env('AZURE_OPENAI_ENDPOINT')!.replace(/\/$/, '')}/openai/deployments/${env('AZURE_OPENAI_DEPLOYMENT')}/chat/completions?api-version=2024-06-01`
      : `${(env('OPENAI_BASE_URL') ?? 'https://api.openai.com/v1').replace(/\/$/, '')}/chat/completions`
    const res = await fetch(url, {
      method: 'POST',
      signal: ctrl.signal,
      headers: azure
        ? { 'content-type': 'application/json', 'api-key': env('AZURE_OPENAI_KEY')! }
        : { 'content-type': 'application/json', authorization: `Bearer ${env('OPENAI_API_KEY')}` },
      body: JSON.stringify({
        ...(azure ? {} : { model: modelOf(provider) }),
        max_tokens: maxTokens,
        temperature: 0.4,
        // gpt-oss models "think" before answering: keep it short so the answer fits in max_tokens
        ...(/gpt-oss/.test(modelOf(provider)) ? { reasoning_effort: 'low' } : {}),
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      }),
    })
    if (!res.ok) return fail(provider, res.status, await res.text())
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] }
    return data.choices?.[0]?.message?.content ?? null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

/** Pulls the first JSON object out of a model reply (models sometimes wrap it in text or code fences). */
export function parseJson<T>(raw: string | null): T | null {
  if (!raw) return null
  const start = raw.indexOf('{')
  const end = raw.lastIndexOf('}')
  if (start < 0 || end <= start) return null
  try {
    return JSON.parse(raw.slice(start, end + 1)) as T
  } catch {
    return null
  }
}
