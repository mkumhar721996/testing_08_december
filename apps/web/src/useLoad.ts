import { useEffect, useState } from 'react'
import { ApiError } from './api/defects'

export type Load<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'forbidden' }
  | { status: 'error' }

type Settled<T> = { key: string; result: Exclude<Load<T>, { status: 'loading' }> }

/** Runs `fetcher` whenever `key` changes; `retry` runs it again. */
export function useLoad<T>(fetcher: () => Promise<T>, key: string): { load: Load<T>; retry: () => void } {
  const [attempt, setAttempt] = useState(0)
  const [settled, setSettled] = useState<Settled<T> | null>(null)
  const fullKey = `${key}#${attempt}`

  useEffect(() => {
    let cancelled = false
    fetcher().then(
      (data) => !cancelled && setSettled({ key: fullKey, result: { status: 'ready', data } }),
      (error: unknown) => {
        if (cancelled) return
        const forbidden = error instanceof ApiError && error.status === 403
        setSettled({ key: fullKey, result: { status: forbidden ? 'forbidden' : 'error' } })
      },
    )
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fullKey])

  const load: Load<T> = settled && settled.key === fullKey ? settled.result : { status: 'loading' }
  return { load, retry: () => setAttempt((n) => n + 1) }
}
