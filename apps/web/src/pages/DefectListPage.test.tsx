import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import DefectListPage from './DefectListPage'
import { never, stubFetch } from '../test-fetch'

const PROJECTS = [
  { id: 1, name: 'Payments portal' },
  { id: 2, name: 'Mobile app' },
]

function defect(id: number, title: string, extra = {}) {
  return {
    id,
    key: `DEF-${id}`,
    title,
    severity: 'High',
    status: 'Open',
    reporter: { id: 7, name: 'Tomas Alvarez' },
    assignee: null,
    created_at: new Date().toISOString(),
    ...extra,
  }
}

function page(items: unknown[], pageNo = 1, total = items.length) {
  return { items, page: pageNo, page_size: 20, total, total_pages: Math.max(1, Math.ceil(total / 20)) }
}

const twenty = Array.from({ length: 20 }, (_, i) => defect(100 - i, `Defect ${100 - i}`))

function open(hash: string) {
  window.location.hash = hash
  return render(<DefectListPage />)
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

describe('DefectListPage', () => {
  it('lists defects in the order received with a link to each detail', async () => {
    stubFetch({
      '/api/projects': { body: PROJECTS },
      '/api/projects/1/defects?page=1': {
        body: page([defect(142, 'Safari checkout button does nothing'), defect(141, 'Refund total rounds down')], 1, 2),
      },
    })
    open('#/projects/1/defects')
    const link = await screen.findByRole('link', { name: 'Refund total rounds down' })
    const titles = screen.getAllByRole('link').map((a) => a.textContent)
    expect(titles).toEqual(['Safari checkout button does nothing', 'Refund total rounds down'])
    expect(screen.getByRole('heading', { name: 'Defects' })).toBeInTheDocument()
    expect(screen.getByText('2 defects in Payments portal, newest first.')).toBeInTheDocument()
    expect(link).toHaveAttribute('href', '#/defects/141')
    expect(screen.getAllByText('Unassigned')).toHaveLength(2)
  })

  it('opens the detail view when a defect is selected', async () => {
    stubFetch({
      '/api/projects': { body: PROJECTS },
      '/api/projects/1/defects?page=1': { body: page([defect(141, 'Refund total rounds down')]) },
    })
    open('#/projects/1/defects')
    fireEvent.click(await screen.findByRole('link', { name: 'Refund total rounds down' }))
    await waitFor(() => expect(window.location.hash).toBe('#/defects/141'))
  })

  it('fetches page 2 on Next and page 1 on Previous', async () => {
    const fetchMock = stubFetch({
      '/api/projects': { body: PROJECTS },
      '/api/projects/1/defects?page=1': { body: page(twenty, 1, 21) },
      '/api/projects/1/defects?page=2': { body: page([defect(1, 'Defect 1 (oldest)')], 2, 21) },
    })
    open('#/projects/1/defects')
    await screen.findByText('Showing 1–20 of 21 defects. Page 1 of 2.')
    expect(screen.getAllByRole('row')).toHaveLength(21)

    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    await screen.findByText('Showing 21–21 of 21 defects. Page 2 of 2.')
    expect(fetchMock).toHaveBeenCalledWith('/api/projects/1/defects?page=2', expect.anything())
    expect(screen.getByRole('link', { name: 'Defect 1 (oldest)' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: 'Previous' }))
    await screen.findByText('Showing 1–20 of 21 defects. Page 1 of 2.')
    expect(fetchMock).toHaveBeenLastCalledWith('/api/projects/1/defects?page=1', expect.anything())
    expect(screen.getAllByRole('row')).toHaveLength(21)
  })

  it('switches project from the project switcher', async () => {
    const fetchMock = stubFetch({
      '/api/projects': { body: PROJECTS },
      '/api/projects/1/defects?page=1': { body: page([defect(142, 'Payments defect')]) },
      '/api/projects/2/defects?page=1': { body: page([defect(118, 'Mobile defect')]) },
    })
    open('#/projects/1/defects')
    await screen.findByRole('link', { name: 'Payments defect' })
    fireEvent.click(screen.getByRole('button', { name: /Payments portal/ }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Mobile app' }))
    await screen.findByRole('link', { name: 'Mobile defect' })
    expect(fetchMock).toHaveBeenCalledWith('/api/projects/2/defects?page=1', expect.anything())
    expect(screen.queryByRole('link', { name: 'Payments defect' })).toBeNull()
  })

  it('shows a loading state', () => {
    stubFetch({ '/api/projects': { body: PROJECTS }, '/api/projects/1/defects?page=1': never })
    open('#/projects/1/defects')
    expect(screen.getByRole('status', { name: 'Loading defects' })).toBeInTheDocument()
  })

  it('shows an empty state', async () => {
    stubFetch({
      '/api/projects': { body: PROJECTS },
      '/api/projects/1/defects?page=1': { body: page([]) },
    })
    open('#/projects/1/defects')
    expect(await screen.findByText('No defects yet in Payments portal')).toBeInTheDocument()
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('shows an error and retries', async () => {
    const answers = {
      '/api/projects': { body: PROJECTS },
      '/api/projects/1/defects?page=1': { status: 500 },
    }
    const fetchMock = stubFetch(answers)
    open('#/projects/1/defects')
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent("The defects couldn't be loaded.")
    answers['/api/projects/1/defects?page=1'] = { body: page([defect(5, 'Back again')]) } as never
    const calls = fetchMock.mock.calls.length
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    })
    await screen.findByRole('link', { name: 'Back again' })
    expect(fetchMock.mock.calls.length).toBeGreaterThan(calls)
  })

  it('tells a non-member nothing about the project and shows no defects', async () => {
    stubFetch({
      '/api/projects': { body: PROJECTS },
      '/api/projects/9/defects?page=1': { status: 403, body: { detail: 'not_a_member' } },
    })
    open('#/projects/9/defects')
    expect(await screen.findByRole('heading', { name: "You're not a member of this project" })).toBeInTheDocument()
    expect(screen.queryByRole('table')).toBeNull()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Go to Payments portal' })).toBeInTheDocument())
  })
})
