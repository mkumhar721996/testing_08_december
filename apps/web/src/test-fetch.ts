import { vi } from 'vitest'

type Answer = { status?: number; body?: unknown } | (() => Promise<never>)

/** Stub `fetch` with answers keyed by request URL (exact match). Returns the mock. */
export function stubFetch(answers: Record<string, Answer>) {
  const mock = vi.fn(async (url: string) => {
    const answer = answers[url]
    if (answer === undefined) throw new Error(`unexpected fetch ${url}`)
    if (typeof answer === 'function') return answer()
    const status = answer.status ?? 200
    return new Response(JSON.stringify(answer.body ?? {}), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })
  })
  vi.stubGlobal('fetch', mock)
  return mock
}

export const never = () => new Promise<never>(() => {})
