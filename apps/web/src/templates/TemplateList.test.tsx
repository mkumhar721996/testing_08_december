import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import TemplateList from './TemplateList'

const summary = {
  id: 1,
  name: 'General onboarding',
  task_count: 6,
  min_days: 0,
  max_days: 30,
  updated_at: '2026-12-12T10:00:00Z',
}

const json = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status }))

const props = { onOpen: vi.fn(), onCreate: vi.fn(), onEdit: vi.fn(), notify: vi.fn() }

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('TemplateList', () => {
  it('renders a row per template with its due-date range', async () => {
    vi.stubGlobal('fetch', vi.fn(() => json([summary])))
    render(<TemplateList {...props} />)
    expect(await screen.findByRole('button', { name: 'General onboarding' })).toBeInTheDocument()
    expect(screen.getByText('0–30 days after start')).toBeInTheDocument()
    expect(screen.getByText('1 template')).toBeInTheDocument()
  })

  it('shows the empty state with a create action', async () => {
    vi.stubGlobal('fetch', vi.fn(() => json([])))
    render(<TemplateList {...props} />)
    expect(await screen.findByText('No onboarding templates yet')).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'Create template' })[1])
    expect(props.onCreate).toHaveBeenCalled()
  })

  it('shows an error and retries', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error('down'))
      .mockImplementation(() => json([summary]))
    vi.stubGlobal('fetch', fetchMock)
    render(<TemplateList {...props} />)
    expect(await screen.findByText('Templates could not be loaded')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('button', { name: 'General onboarding' })).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('shows loading while the request is pending', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
    render(<TemplateList {...props} />)
    expect(screen.getByText('Loading templates…')).toBeInTheDocument()
  })

  it('deletes a template after confirming and removes its row', async () => {
    const fetchMock = vi.fn((_url: string, init?: RequestInit) =>
      init?.method === 'DELETE' ? Promise.resolve(new Response(null, { status: 204 })) : json([summary]),
    )
    vi.stubGlobal('fetch', fetchMock)
    render(<TemplateList {...props} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Delete General onboarding' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Delete template' }))
    await waitFor(() =>
      expect(screen.queryByText('General onboarding')).not.toBeInTheDocument(),
    )
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/onboarding-templates/1',
      expect.objectContaining({ method: 'DELETE' }),
    )
    expect(props.notify).toHaveBeenCalledWith('Template deleted. Assigned tasks are unchanged.')
  })
})
