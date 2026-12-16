import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import App from '../App'
import MenuPage from './MenuPage'
import type { MenuResponse } from './types'

const CATEGORIES = [
  { id: 'starters', name: 'Starters' },
  { id: 'mains', name: 'Mains' },
]

const ITEMS = [
  { category: 'starters', id: 'pb', name: 'Pizza Bread' },
  { category: 'mains', id: 'mp', name: 'Margherita Pizza' },
  { category: 'starters', id: 'cs', name: 'Caesar Salad' },
]

function payload(q: string | null, category: string | null): MenuResponse {
  const needle = (q ?? '').trim().toLowerCase()
  const sections = CATEGORIES.filter((c) => !category || c.id === category)
    .map((c) => ({
      category: c,
      items: ITEMS.filter(
        (i) => i.category === c.id && i.name.toLowerCase().includes(needle),
      ).map((i) => ({
        id: i.id,
        name: i.name,
        description: `About ${i.name}`,
        price_cents: 1300,
        sold_out: false,
        photo_url: null,
        allergens: [],
      })),
    }))
    .filter((s) => s.items.length > 0)
  return { categories: CATEGORIES, sections, total_count: ITEMS.length }
}

const json = (body: unknown) => Promise.resolve(new Response(JSON.stringify(body)))

let fetchMock: ReturnType<typeof vi.fn>

function mockMenu() {
  fetchMock = vi.fn((url: string) => {
    const u = new URL(url, 'http://test')
    return json(payload(u.searchParams.get('q'), u.searchParams.get('category')))
  })
  vi.stubGlobal('fetch', fetchMock)
}

const userEvent = {
  type: async (el: HTMLElement, value: string) => {
    fireEvent.change(el, { target: { value } })
  },
  click: async (el: HTMLElement) => {
    fireEvent.click(el)
  },
}

const urls = () => fetchMock.mock.calls.map((c) => c[0] as string)

beforeEach(mockMenu)
afterEach(() => vi.unstubAllGlobals())

describe('MenuPage', () => {
  it('shows only the matching item when searching by name (AC1)', async () => {
    render(<MenuPage />)
    await screen.findByText('Caesar Salad')
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search the menu' }), 'Pizza')
    await waitFor(() => expect(urls()).toContain('/api/menu?q=Pizza'))
    await waitFor(() => expect(screen.queryByText('Caesar Salad')).not.toBeInTheDocument())
    expect(screen.getByText('Margherita Pizza')).toBeInTheDocument()
  })

  it('filters by category chip (AC2)', async () => {
    render(<MenuPage />)
    await screen.findByText('Caesar Salad')
    await userEvent.click(screen.getByRole('button', { name: 'Starters' }))
    expect(screen.getByRole('button', { name: 'Starters' })).toHaveAttribute('aria-pressed', 'true')
    await waitFor(() => expect(urls()).toContain('/api/menu?category=starters'))
    await waitFor(() => expect(screen.queryByText('Margherita Pizza')).not.toBeInTheDocument())
  })

  it('matches lower-case partial text (AC6)', async () => {
    render(<MenuPage />)
    await screen.findByText('Caesar Salad')
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search the menu' }), 'gherita')
    await waitFor(() => expect(urls()).toContain('/api/menu?q=gherita'))
    await waitFor(() => expect(screen.queryByText('Caesar Salad')).not.toBeInTheDocument())
    expect(screen.getByText('Margherita Pizza')).toBeInTheDocument()
  })

  it('combines name and category (AC7)', async () => {
    render(<MenuPage />)
    await screen.findByText('Caesar Salad')
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search the menu' }), 'pizza')
    await userEvent.click(screen.getByRole('button', { name: 'Starters' }))
    await waitFor(() => expect(urls()).toContain('/api/menu?q=pizza&category=starters'))
    await waitFor(() => expect(screen.queryByText('Margherita Pizza')).not.toBeInTheDocument())
    expect(screen.getByText('Pizza Bread')).toBeInTheDocument()
  })

  it('tells the customer nothing was found and clears the filter (AC3)', async () => {
    render(<MenuPage />)
    await screen.findByText('Caesar Salad')
    const input = screen.getByRole('searchbox', { name: 'Search the menu' })
    await userEvent.type(input, 'Sushi')
    expect(
      await screen.findByRole('heading', { name: 'No items found for “Sushi”' }),
    ).toBeInTheDocument()
    expect(screen.getByText('No items found')).toBeInTheDocument()
    fetchMock.mockClear()
    await userEvent.click(screen.getAllByRole('button', { name: 'Clear search and filter' })[0])
    expect(input).toHaveValue('')
    expect(input).toHaveFocus()
    await waitFor(() => expect(urls()).toContain('/api/menu'))
  })

  it('works for a visitor who is not signed in (AC4, AC5)', async () => {
    render(<App />)
    await screen.findByText('Caesar Salad')
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search the menu' }), 'Pizza')
    await userEvent.click(screen.getByRole('button', { name: 'Starters' }))
    await waitFor(() => expect(urls()).toContain('/api/menu?q=Pizza&category=starters'))
    for (const call of fetchMock.mock.calls) {
      const headers = new Headers((call[1] as RequestInit | undefined)?.headers)
      expect(headers.has('Authorization')).toBe(false)
    }
  })

  it('shows a loading state while the menu is pending', () => {
    fetchMock.mockReturnValue(new Promise(() => {}))
    render(<MenuPage />)
    expect(screen.getByRole('group', { name: 'Loading the menu' })).toBeInTheDocument()
  })

  it('shows the empty-menu state', async () => {
    fetchMock.mockImplementation(() =>
      json({ categories: [], sections: [], total_count: 0 }),
    )
    render(<MenuPage />)
    expect(await screen.findByText('The menu is being updated')).toBeInTheDocument()
  })

  it('shows an error and retries', async () => {
    fetchMock.mockImplementationOnce(() => Promise.reject(new Error('down')))
    render(<MenuPage />)
    expect(await screen.findByRole('alert')).toHaveTextContent('The menu did not load.')
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Caesar Salad')).toBeInTheDocument()
  })
})
