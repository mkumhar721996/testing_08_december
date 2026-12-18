import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import RegisterHireForm from './RegisterHireForm'

const managers = [{ id: 1, name: 'Priya Nair', job_title: 'Head of Engineering' }]
const created = {
  id: 7,
  name: 'Jordan Okafor',
  work_email: 'jordan.okafor@product.example',
  job_title: 'Platform engineer',
  manager_id: 1,
  start_date: '2027-01-11',
  onboarding_started_at: null,
}

function json(body: unknown, status = 200) {
  return Promise.resolve(new Response(JSON.stringify(body), { status }))
}

let postResponse: () => Promise<Response>
let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
  window.location.hash = '#/new-hires/new'
  postResponse = () => json(created, 201)
  fetchMock = vi.fn((url: string, init?: RequestInit) =>
    init?.method === 'POST' ? postResponse() : json(managers),
  )
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => vi.unstubAllGlobals())

async function fill(email = 'jordan.okafor@product.example') {
  await screen.findByRole('option', { name: /Priya Nair/ })
  fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Jordan Okafor' } })
  fireEvent.change(screen.getByLabelText('Work email'), { target: { value: email } })
  fireEvent.change(screen.getByLabelText('Job title'), { target: { value: 'Platform engineer' } })
  fireEvent.change(screen.getByLabelText('Manager'), { target: { value: '1' } })
  fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2027-01-11' } })
}

const posted = () => fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')

describe('RegisterHireForm', () => {
  it('shows the start onboarding action on the creation screen', () => {
    render(<RegisterHireForm />)
    expect(screen.getByRole('button', { name: 'Create record and start onboarding' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Create record' })).toBeInTheDocument()
  })

  it('shows no import action', () => {
    render(<RegisterHireForm />)
    expect(screen.queryByRole('button', { name: /import/i })).toBeNull()
    expect(screen.queryByRole('link', { name: /import/i })).toBeNull()
  })

  it('create and start sends start_onboarding true, create sends false', async () => {
    render(<RegisterHireForm />)
    await fill()
    fireEvent.click(screen.getByRole('button', { name: 'Create record and start onboarding' }))
    await waitFor(() => expect(posted()).toHaveLength(1))
    expect(JSON.parse(posted()[0][1].body)).toMatchObject({ start_onboarding: true, manager_id: 1 })
    await waitFor(() => expect(window.location.hash).toBe('#/new-hires/7'))
  })

  it('create record sends start_onboarding false', async () => {
    render(<RegisterHireForm />)
    await fill()
    fireEvent.click(screen.getByRole('button', { name: 'Create record' }))
    await waitFor(() => expect(posted()).toHaveLength(1))
    expect(JSON.parse(posted()[0][1].body)).toMatchObject({ start_onboarding: false })
  })

  it('shows field errors and sends nothing when fields are empty', async () => {
    render(<RegisterHireForm />)
    fireEvent.click(screen.getByRole('button', { name: 'Create record' }))
    expect(await screen.findByText('Enter the new hire\'s full name.')).toBeInTheDocument()
    expect(posted()).toHaveLength(0)
  })

  it('rejects a held work email on the field, keeps what was typed and stays put', async () => {
    postResponse = () =>
      json(
        {
          detail: [
            { loc: ['body', 'work_email'], msg: 'This work email already belongs to another employee.', type: 'duplicate_work_email' },
          ],
        },
        422,
      )
    render(<RegisterHireForm />)
    await fill('priya.nair@product.example')
    fireEvent.click(screen.getByRole('button', { name: 'Create record' }))
    expect(await screen.findByText(/already belongs to another employee/)).toBeInTheDocument()
    expect(screen.getByLabelText('Work email')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Full name')).toHaveValue('Jordan Okafor')
    expect(screen.getByRole('alert')).toHaveTextContent('no new hire record was created')
    expect(window.location.hash).toBe('#/new-hires/new')
  })
})
