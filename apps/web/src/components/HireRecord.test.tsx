import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import HireRecord from './HireRecord'

const base = {
  id: 7,
  name: 'Jordan Okafor',
  work_email: 'jordan.okafor@product.example',
  job_title: 'Platform engineer',
  manager_id: 1,
  start_date: '2027-01-11',
  onboarding_started_at: null as string | null,
}

function json(body: unknown, status = 200) {
  return Promise.resolve(new Response(JSON.stringify(body), { status }))
}

let employee: typeof base
let fetchMock: ReturnType<typeof vi.fn>

function setup(startedAt: string | null) {
  employee = { ...base, onboarding_started_at: startedAt }
  const tasks: unknown[] = []
  fetchMock = vi.fn((url: string, init?: RequestInit) => {
    if (url.endsWith('/onboarding/start')) {
      employee = { ...employee, onboarding_started_at: '2026-12-18T09:00:00Z' }
      return json(employee)
    }
    if (url.endsWith('/tasks') && init?.method === 'POST') {
      const task = { id: 1, employee_id: 7, title: JSON.parse(init.body as string).title }
      tasks.push(task)
      return json(task, 201)
    }
    if (url.endsWith('/tasks')) return json(tasks)
    if (url === '/api/employees') return json([{ id: 1, name: 'Priya Nair', job_title: 'Head' }])
    return json(employee)
  })
  vi.stubGlobal('fetch', fetchMock)
}

const taskPosts = () =>
  fetchMock.mock.calls.filter(([url, init]) => String(url).endsWith('/tasks') && init?.method === 'POST')

beforeEach(() => vi.useRealTimers())
afterEach(() => vi.unstubAllGlobals())

describe('HireRecord', () => {
  it('starts onboarding and shows it as started', async () => {
    setup(null)
    render(<HireRecord employeeId={7} />)
    expect(await screen.findByText('Not started')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Start onboarding' }))
    expect(await screen.findByText('Started')).toBeInTheDocument()
    expect(screen.queryByText('Not started')).toBeNull()
  })

  it('refuses to assign a task before onboarding starts and makes no request', async () => {
    setup(null)
    render(<HireRecord employeeId={7} />)
    await screen.findByText('Not started')
    fireEvent.click(screen.getByRole('button', { name: /Assign task/ }))
    expect(screen.getByRole('alert')).toHaveTextContent('No task was assigned')
    expect(taskPosts()).toHaveLength(0)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('assigns a task once onboarding has started', async () => {
    setup('2026-12-18T09:00:00Z')
    render(<HireRecord employeeId={7} />)
    await screen.findByText('Started')
    fireEvent.click(screen.getByRole('button', { name: /Assign task/ }))
    fireEvent.change(screen.getByLabelText('Task'), { target: { value: 'Set up laptop and accounts' } })
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Assign task' }))
    expect(await screen.findByText('Set up laptop and accounts')).toBeInTheDocument()
    await waitFor(() => expect(taskPosts()).toHaveLength(1))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('shows an error when the record cannot be loaded', async () => {
    vi.stubGlobal('fetch', vi.fn(() => json({ detail: 'Employee not found.' }, 404)))
    render(<HireRecord employeeId={9} />)
    expect(await screen.findByText(/could not load this record/)).toBeInTheDocument()
  })
})
