import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import DefectDetailPage from './DefectDetailPage'
import { never, stubFetch } from '../test-fetch'

const FULL = {
  id: 142,
  key: 'DEF-142',
  title: 'Safari checkout button does nothing after timeout',
  description: 'The Pay now button stops responding.\nNo request is sent.',
  severity: 'High',
  priority: null,
  status: 'Open',
  reporter: { id: 1, name: 'Maya Kowalski' },
  assignee: { id: 2, name: 'Tomas Alvarez' },
  steps_to_reproduce: 'Sign in and add any item\n\nLeave checkout open for 30 minutes\nSelect Pay now',
  environment: 'Safari 17 on macOS 14, staging build 2.8.1',
  created_at: '2026-12-01T09:00:00',
  project: { id: 1, name: 'Payments portal' },
  attachments: [{ id: 9, filename: 'checkout-error.png', size_bytes: 1887436 }],
}

function open() {
  window.location.hash = '#/defects/142'
  return render(<DefectDetailPage />)
}

// jsdom delivers hashchange asynchronously; flush it so one test's navigation cannot leak into the next.
const settleHash = () => new Promise((resolve) => setTimeout(resolve, 0))

beforeEach(async () => {
  window.location.hash = ''
  await settleHash()
})
afterEach(async () => {
  cleanup()
  vi.unstubAllGlobals()
  window.location.hash = ''
  await settleHash()
})

describe('DefectDetailPage', () => {
  it('shows every field of the defect', async () => {
    stubFetch({ '/api/defects/142': { body: FULL } })
    open()
    expect(await screen.findByRole('heading', { level: 1, name: FULL.title })).toBeInTheDocument()
    expect(screen.getByText(/The Pay now button stops responding/)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Steps to reproduce' })).toBeInTheDocument()
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Sign in and add any item',
      'Leave checkout open for 30 minutes',
      'Select Pay now',
    ])
    expect(screen.getByText('Safari 17 on macOS 14, staging build 2.8.1')).toBeInTheDocument()
    expect(screen.getByText('checkout-error.png')).toBeInTheDocument()
    expect(screen.getByText('1.8 MB')).toBeInTheDocument()
    expect(screen.getByText('High')).toBeInTheDocument()
    expect(screen.getByText('Not set')).toBeInTheDocument()
    expect(screen.getByText('Open')).toBeInTheDocument()
    expect(screen.getByText('Maya Kowalski')).toBeInTheDocument()
    expect(screen.getByText('Tomas Alvarez')).toBeInTheDocument()
    expect(screen.getAllByText('Payments portal').length).toBeGreaterThan(0)
    expect(screen.getByText('DEF-142', { exact: false })).toBeInTheDocument()
  })

  it('says what the reporter skipped', async () => {
    stubFetch({
      '/api/defects/142': {
        body: { ...FULL, steps_to_reproduce: null, environment: null, attachments: [], assignee: null, priority: 'High' },
      },
    })
    open()
    await screen.findByRole('heading', { level: 1, name: FULL.title })
    expect(screen.getByText(/The reporter didn't add steps to reproduce/)).toBeInTheDocument()
    expect(screen.getByText(/The reporter didn't add an environment/)).toBeInTheDocument()
    expect(screen.getByText('No attachments.')).toBeInTheDocument()
    expect(screen.getByText('Unassigned')).toBeInTheDocument()
    expect(screen.queryByText('Not set')).toBeNull()
  })

  it('shows a loading state', () => {
    stubFetch({ '/api/defects/142': never })
    open()
    expect(screen.getByRole('status', { name: 'Loading the defect' })).toBeInTheDocument()
  })

  it('shows an error with retry', async () => {
    const answers: Record<string, never> = { '/api/defects/142': { status: 500 } as never }
    stubFetch(answers)
    open()
    expect(await screen.findByRole('alert')).toHaveTextContent("This defect couldn't be loaded.")
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Back to defects' })).toBeInTheDocument()
    answers['/api/defects/142'] = { body: FULL } as never
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { level: 1, name: FULL.title })).toBeInTheDocument()
  })

  it('does not show the defect to a non-member', async () => {
    stubFetch({ '/api/defects/142': { status: 403, body: { detail: 'not_a_member' } } })
    open()
    expect(await screen.findByRole('heading', { name: "This defect isn't available" })).toBeInTheDocument()
    expect(screen.getByText('Only project members can open it')).toBeInTheDocument()
    expect(screen.queryByText(FULL.title)).toBeNull()
  })
})
