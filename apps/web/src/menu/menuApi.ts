import type { MenuFilter, MenuResponse } from './types'

export async function fetchMenu(
  { q, category }: MenuFilter,
  signal?: AbortSignal,
): Promise<MenuResponse> {
  const params = new URLSearchParams()
  if (q.trim()) params.set('q', q.trim())
  if (category) params.set('category', category)
  const query = params.toString()
  const response = await fetch(query ? `/api/menu?${query}` : '/api/menu', { signal })
  if (!response.ok) throw new Error(`Menu request failed with ${response.status}`)
  return (await response.json()) as MenuResponse
}
