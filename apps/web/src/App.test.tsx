import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import App from './App'
import { stubFetch } from './test-fetch'

const PROJECTS = [{ id: 1, name: 'Payments portal' }]
const DEFECT = {
  id: 141,
  key: 'DEF-141',
  title: 'Refund total rounds down by one unit for JPY orders',
  severity: 'Medium',
  status: 'Open',
  reporter: { id: 7, name: 'Priya Nair' },
  assignee: null,
  created_at: '2026-12-01T09:00:00',
}
const LIST = { items: [DEFECT], page: 1, page_size: 20, total: 1, total_pages: 1 }
const DETAIL = {
  ...DEFECT,
  description: 'Partial refunds are one yen short.',
  priority: null,
  steps_to_reproduce: null,
  environment: null,
  project: PROJECTS[0],
  attachments: [],
}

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

describe('App', () => {
  it('renders the shell and sends the home route to the first project list', async () => {
    stubFetch({
      '/api/projects': { body: PROJECTS },
      '/api/projects/1/defects?page=1': { body: LIST },
    })
    render(<App />)
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    expect(screen.getByText('Product')).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: DEFECT.title })).toBeInTheDocument()
    expect(await screen.findByRole('heading', { level: 1, name: 'Defects' })).toBeInTheDocument()
  })

  it('opens the defect detail when a defect is selected', async () => {
    stubFetch({
      '/api/projects': { body: PROJECTS },
      '/api/projects/1/defects?page=1': { body: LIST },
      '/api/defects/141': { body: DETAIL },
    })
    render(<App />)
    const link = await screen.findByRole('link', { name: DEFECT.title })
    await act(async () => {
      fireEvent.click(link)
    })
    await waitFor(() => expect(window.location.hash).toBe('#/defects/141'))
    expect(await screen.findByRole('heading', { level: 1, name: DEFECT.title })).toBeInTheDocument()
  })

  it('says so when the user has no project', async () => {
    stubFetch({ '/api/projects': { body: [] } })
    render(<App />)
    expect(await screen.findByRole('heading', { name: "You're not in any project yet" })).toBeInTheDocument()
  })
})
