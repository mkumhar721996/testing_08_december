import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import TemplateEditor from './TemplateEditor'

const existing = {
  id: 4,
  name: 'Remote hire',
  updated_at: '2026-12-02T10:00:00Z',
  tasks: [{ title: 'Ship equipment', days_after_start: 0 }],
}

let fetchMock: ReturnType<typeof vi.fn>
const onSaved = vi.fn()
const onCancel = vi.fn()

const respond = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status }))

beforeEach(() => {
  fetchMock = vi.fn(() => respond({ ...existing }, 201))
  vi.stubGlobal('fetch', fetchMock)
  onSaved.mockClear()
  onCancel.mockClear()
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const fillCreate = (days: string) => {
  fireEvent.change(screen.getByLabelText('Template name'), { target: { value: 'General' } })
  fireEvent.change(screen.getByLabelText('Task 1'), { target: { value: 'Sign contract' } })
  fireEvent.change(screen.getByLabelText('Days after start date'), { target: { value: days } })
}

describe('TemplateEditor', () => {
  it.each([
    ['', 'Enter the number of days after the start date.'],
    ['-1', 'Use 0 or more. A task cannot be due before the start date.'],
    ['1.5', '1.5 is not a whole number. Use 1 or 2, not 1.5.'],
  ])('rejects days %j without calling the API', (days, message) => {
    render(<TemplateEditor onSaved={onSaved} onCancel={onCancel} />)
    fillCreate(days)
    fireEvent.click(screen.getByRole('button', { name: 'Save template' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Template not saved')
    expect(screen.getByText(message)).toBeInTheDocument()
    expect(screen.getByLabelText('Days after start date')).toHaveValue(days)
    expect(screen.getByLabelText('Days after start date')).toHaveAttribute('aria-invalid', 'true')
    expect(fetchMock).not.toHaveBeenCalled()
    expect(onSaved).not.toHaveBeenCalled()
  })

  it('saves 0 days as a number', async () => {
    render(<TemplateEditor onSaved={onSaved} onCancel={onCancel} />)
    fillCreate('0')
    fireEvent.click(screen.getByRole('button', { name: 'Save template' }))
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(4))
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/onboarding-templates')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual({
      name: 'General',
      tasks: [{ title: 'Sign contract', days_after_start: 0 }],
    })
  })

  it('shows an error with retry when the template cannot be loaded', async () => {
    fetchMock.mockImplementationOnce(() => Promise.reject(new Error('down')))
    fetchMock.mockImplementation(() => respond(existing))
    render(<TemplateEditor id={4} onSaved={onSaved} onCancel={onCancel} />)
    expect(await screen.findByRole('alert')).toHaveTextContent('could not be loaded')
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByDisplayValue('Ship equipment')).toBeInTheDocument()
  })

  it('edits an existing template and saves with PUT', async () => {
    fetchMock.mockImplementation(() => respond(existing))
    render(<TemplateEditor id={4} onSaved={onSaved} onCancel={onCancel} />)
    expect(await screen.findByDisplayValue('Ship equipment')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Days after start date'), { target: { value: '9' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add task' }))
    fireEvent.change(screen.getByLabelText('Task 2'), { target: { value: 'Call' } })
    fireEvent.change(screen.getAllByLabelText('Days after start date')[1], {
      target: { value: '2' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save template' }))
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(4))
    const put = fetchMock.mock.calls.find(([, init]) => init?.method === 'PUT')!
    expect(put[0]).toBe('/api/onboarding-templates/4')
    expect(JSON.parse(put[1].body).tasks).toEqual([
      { title: 'Ship equipment', days_after_start: 9 },
      { title: 'Call', days_after_start: 2 },
    ])
  })

  it('renders a server 422 next to the field', async () => {
    fetchMock.mockImplementation(() =>
      respond(
        {
          detail: [
            { loc: ['body', 'tasks', 0, 'days_after_start'], msg: 'bad', type: 'int_parsing' },
          ],
        },
        422,
      ),
    )
    render(<TemplateEditor onSaved={onSaved} onCancel={onCancel} />)
    fillCreate('3')
    fireEvent.click(screen.getByRole('button', { name: 'Save template' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Template not saved')
    expect(screen.getByLabelText('Days after start date')).toHaveAttribute('aria-invalid', 'true')
    expect(onSaved).not.toHaveBeenCalled()
  })
})
