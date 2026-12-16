import { useCallback, useEffect, useState } from 'react'
import { fetchMenu } from './menuApi'
import type { MenuFilter, MenuResponse } from './types'

const SEARCH_DEBOUNCE_MS = 250

export type MenuStatus = 'loading' | 'ready' | 'error'

export function useMenu() {
  const [filter, setFilter] = useState<MenuFilter>({ q: '', category: null })
  const [status, setStatus] = useState<MenuStatus>('loading')
  const [data, setData] = useState<MenuResponse | null>(null)
  const [attempt, setAttempt] = useState(0)

  const [debouncedQ, setDebouncedQ] = useState(filter.q)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQ(filter.q), SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [filter.q])

  const category = filter.category
  useEffect(() => {
    const controller = new AbortController()
    fetchMenu({ q: debouncedQ, category }, controller.signal)
      .then((result) => {
        setData(result)
        setStatus('ready')
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        console.error(error)
        setStatus('error')
      })
    return () => controller.abort()
  }, [debouncedQ, category, attempt])

  const retry = useCallback(() => {
    setStatus('loading')
    setAttempt((n) => n + 1)
  }, [])

  return {
    filter,
    setQuery: (q: string) => setFilter((f) => ({ ...f, q })),
    setCategory: (category: string | null) => setFilter((f) => ({ ...f, category })),
    clear: () => {
      setFilter({ q: '', category: null })
      setDebouncedQ('')
    },
    appliedQ: debouncedQ,
    status,
    data,
    retry,
  }
}
