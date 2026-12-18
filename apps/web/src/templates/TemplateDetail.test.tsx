import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import TemplateDetail from './TemplateDetail'

const template = {
  id: 1,
  name: 'General onboarding',
  updated_at: '2026-12-12T10:00:00Z',
  tasks: [
    { title: 'Sign contract', days_after_start: 0 },
    { title: 'Set up laptop', days_after_start: 1 },
    { title: 'Security training', days_after_start: 7 },
  ],
}

const props = { id: 1, onBack: vi.fn(), onEdit: vi.fn(), onDeleted: vi.fn() }

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('TemplateDetail', () => {
  beforeEach(() => vi.clearAllMocks())

  it('shows each task with its due date and the assigned-tasks note', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(JSON.stringify(template)))),
    )
    render(<TemplateDetail {...props} />)
    expect(await screen.findByRole('heading', { name: 'General onboarding' })).toBeInTheDocument()
    expect(screen.getByText('0 days after start date')).toBeInTheDocument()
    expect(screen.getByText('1 day after start date')).toBeInTheDocument()
    expect(screen.getByText('7 days after start date')).toBeInTheDocument()
    expect(screen.getByText(/does not change tasks already assigned/i)).toBeInTheDocument()
    expect(screen.getByText(/3 tasks/)).toBeInTheDocument()
  })

  it('deletes the template and reports it', async () => {
    const fetchMock = vi.fn((_url: string, init?: RequestInit) =>
      Promise.resolve(
        init?.method === 'DELETE'
          ? new Response(null, { status: 204 })
          : new Response(JSON.stringify(template)),
      ),
    )
    vi.stubGlobal('fetch', fetchMock)
    render(<TemplateDetail {...props} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Delete template' }))
    expect(screen.getByRole('dialog')).toHaveTextContent('3 tasks')
    fireEvent.click(screen.getAllByRole('button', { name: 'Delete template' })[1])
    await waitFor(() => expect(props.onDeleted).toHaveBeenCalled())
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/onboarding-templates/1',
      expect.objectContaining({ method: 'DELETE' }),
    )
  })
})
