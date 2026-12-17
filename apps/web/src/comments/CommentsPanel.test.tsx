import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { CommentsPanel } from './CommentsPanel'

type Row = { id: string; author_id?: string; author_name: string; body: string; created_at: string }

function mockFetch(rows: Row[], status = 200) {
  const fn = vi.fn(async (_url: string, init?: RequestInit) => {
    if (init?.method === 'POST') {
      return new Response(JSON.stringify(rows[0] ?? {}), { status: status === 200 ? 201 : status })
    }
    return new Response(JSON.stringify(rows), { status })
  })
  vi.stubGlobal('fetch', fn)
  return fn
}

const ROWS: Row[] = [
  { id: '1', author_name: 'Alice A', body: 'first', created_at: '2026-12-01T10:00:00Z' },
  { id: '2', author_name: 'Bob B', body: 'second', created_at: '2026-12-01T11:00:00Z' },
]

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('CommentsPanel', () => {
  it('lists comments in API order with author and time', async () => {
    mockFetch(ROWS)
    render(<CommentsPanel defectId="d1" />)
    const items = await screen.findAllByRole('listitem')
    expect(items[0]).toHaveTextContent('Alice A')
    expect(items[0]).toHaveTextContent('first')
    expect(items[1]).toHaveTextContent('second')
    expect(items[0].querySelector('time')).toHaveAttribute('datetime', '2026-12-01T10:00:00Z')
  })

  it('shows the empty state', async () => {
    mockFetch([])
    render(<CommentsPanel defectId="d1" />)
    expect(await screen.findByText(/No comments yet/)).toBeInTheDocument()
  })

  it('shows an error with retry', async () => {
    mockFetch([], 500)
    render(<CommentsPanel defectId="d1" />)
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })

  it('does not call the API for an empty comment', async () => {
    const fetchMock = mockFetch([])
    render(<CommentsPanel defectId="d1" />)
    fireEvent.click(await screen.findByRole('button', { name: 'Add comment' }))
    expect(screen.getByText('Write a comment before adding it.')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('posts a comment and reloads the list', async () => {
    const fetchMock = mockFetch(ROWS)
    render(<CommentsPanel defectId="d1" />)
    await screen.findAllByRole('listitem')
    fireEvent.change(screen.getByLabelText('Comment'), { target: { value: 'hello' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add comment' }))
    await vi.waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        '/defects/d1/comments',
        expect.objectContaining({ method: 'POST', body: JSON.stringify({ body: 'hello' }) }),
      ),
    )
    await vi.waitFor(() => expect(fetchMock.mock.calls.filter((c) => !c[1]?.method).length).toBe(2))
  })
})
