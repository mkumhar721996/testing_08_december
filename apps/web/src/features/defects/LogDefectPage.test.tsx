import { afterEach, describe, it, expect, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import LogDefectPage from './LogDefectPage'

const projects = [
  { id: 'p1', name: 'Payments portal' },
  { id: 'p2', name: 'Mobile app' },
]
const me = { id: 'u1', display_name: 'MK' }

function json(body: unknown, status = 200) {
  return Promise.resolve(new Response(JSON.stringify(body), { status }))
}

function mockFetch(post?: () => Promise<Response>) {
  const fn = vi.fn((url: string, init?: RequestInit) => {
    if (init?.method === 'POST') return post!()
    return url.endsWith('/me') ? json(me) : json(projects)
  })
  vi.stubGlobal('fetch', fn)
  return fn
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

async function renderReady(post?: () => Promise<Response>) {
  const fetchMock = mockFetch(post)
  render(<LogDefectPage />)
  await screen.findByLabelText(/^Project/)
  return fetchMock
}

function fill({ title = 'Checkout fails', description = 'It breaks', project = 'p1', severity = 'High' } = {}) {
  fireEvent.change(screen.getByLabelText(/^Project/), { target: { value: project } })
  fireEvent.change(screen.getByLabelText(/^Title/), { target: { value: title } })
  fireEvent.change(screen.getByLabelText(/^Description/), { target: { value: description } })
  if (severity) fireEvent.click(screen.getByLabelText(new RegExp(`^${severity}`)))
}

function attach(...names: string[]) {
  const files = names.map((n) => new File(['x'], n, { type: 'text/plain' }))
  fireEvent.change(screen.getByLabelText(/^Attachments/), { target: { files } })
}

const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Log defect' }))

describe('LogDefectPage', () => {
  it('shows skeleton rows while projects load', () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
    render(<LogDefectPage />)
    expect(screen.getByLabelText('Loading the defect form')).toHaveAttribute('aria-busy', 'true')
    expect(screen.queryByLabelText(/^Title/)).toBeNull()
  })

  it('says so when the user is in no project', async () => {
    vi.stubGlobal('fetch', vi.fn((url: string) => (url.endsWith('/me') ? json(me) : json([]))))
    render(<LogDefectPage />)
    expect(await screen.findByText(/not in a project yet/i)).toBeInTheDocument()
  })

  it('test_form_has_no_priority_field', async () => {
    await renderReady()
    expect(screen.queryByLabelText(/priority/i)).toBeNull()
    expect(screen.queryByRole('combobox', { name: /priority/i })).toBeNull()
  })

  it('lists only the projects the API returns and shows the reporter as you', async () => {
    await renderReady()
    expect(screen.getByRole('option', { name: 'Mobile app' })).toBeInTheDocument()
    expect(screen.getByText('(you)')).toBeInTheDocument()
  })

  it('shows the error summary and keeps typed values on invalid submit', async () => {
    const fetchMock = await renderReady()
    fireEvent.change(screen.getByLabelText(/^Title/), { target: { value: 't'.repeat(256) } })
    submit()
    expect(screen.getByRole('alert')).toHaveTextContent("Your defect isn't logged yet.")
    expect(screen.getByRole('alert')).toHaveTextContent('Everything you typed is kept.')
    expect(screen.getByLabelText(/^Title/)).toHaveValue('t'.repeat(256))
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false)
  })

  it('counts characters live and flags the limit', async () => {
    await renderReady()
    fireEvent.change(screen.getByLabelText(/^Description/), { target: { value: 'd'.repeat(10000) } })
    expect(screen.getByText('10,000 / 10,000')).toBeInTheDocument()
    expect(screen.getByText('0 / 255')).toBeInTheDocument()
  })

  it('attaches five files and rejects a sixth', async () => {
    await renderReady()
    attach('1.log', '2.log', '3.log', '4.log', '5.log')
    expect(screen.getByText('5 of 5 files attached.')).toBeInTheDocument()
    attach('Crash-report-6.log')
    expect(screen.getByRole('alert')).toHaveTextContent("Crash-report-6.log wasn't attached.")
    expect(screen.getByText('5 of 5 files attached.')).toBeInTheDocument()
  })

  it('removes an attached file', async () => {
    await renderReady()
    attach('a.log')
    fireEvent.click(screen.getByRole('button', { name: 'Remove a.log' }))
    expect(screen.getByText('No files attached.')).toBeInTheDocument()
  })

  it('shows Not set for priority after the defect is logged', async () => {
    await renderReady(() =>
      json(
        {
          id: 'd1',
          project: projects[0],
          title: 'Checkout fails',
          severity: 'High',
          reporter: me,
          priority: null,
          attachment_count: 1,
          created_at: '2026-12-18T00:00:00Z',
        },
        201,
      ),
    )
    fill()
    attach('a.log')
    submit()
    expect(await screen.findByText('Defect logged.')).toBeInTheDocument()
    expect(screen.getByText('Priority').nextElementSibling).toHaveTextContent('Not set')
    expect(screen.getByText('1 file')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Log another defect' }))
    expect(await screen.findByLabelText(/^Title/)).toHaveValue('')
  })

  it('shows the server-error alert and keeps typed values when fetch rejects', async () => {
    await renderReady(() => Promise.reject(new TypeError('network')))
    fill()
    submit()
    expect(await screen.findByText("We couldn't log your defect.")).toBeInTheDocument()
    expect(screen.getByLabelText(/^Title/)).toHaveValue('Checkout fails')
  })

  it('shows the not-a-member alert on 403 and keeps the typed title', async () => {
    await renderReady(() => json({ detail: 'Not a member of this project' }, 403))
    fill()
    submit()
    await waitFor(() => expect(screen.getByText(/You're not a member of/)).toBeInTheDocument())
    expect(screen.getByLabelText(/^Title/)).toHaveValue('Checkout fails')
  })

  it('shows the server field errors on 422', async () => {
    await renderReady(() =>
      json({ errors: [{ field: 'title', message: 'The title is too long.' }] }, 422),
    )
    fill()
    submit()
    expect(await screen.findAllByText('The title is too long.')).not.toHaveLength(0)
  })
})
