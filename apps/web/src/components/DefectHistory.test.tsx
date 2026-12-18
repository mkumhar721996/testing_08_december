import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within, fireEvent } from '@testing-library/react'
import DefectHistory from './DefectHistory'
import * as api from '../api/history'
import { HistoryAccessError, HistoryLoadError, type HistoryEntry } from '../api/history'

vi.mock('../api/history', async (orig) => ({
  ...(await orig<typeof import('../api/history')>()),
  fetchDefectHistory: vi.fn(),
}))

const fetchMock = vi.mocked(api.fetchDefectHistory)

const newer: HistoryEntry = {
  id: 2,
  kind: 'status',
  field: 'status',
  old_value: 'Open',
  new_value: 'Rejected',
  reason: 'Cannot reproduce',
  actor: { id: 7, name: 'Asha Rao' },
  created_at: '2026-12-18T10:00:00Z',
}
const older: HistoryEntry = {
  id: 1,
  kind: 'field',
  field: 'severity',
  old_value: 'High',
  new_value: 'Low',
  reason: null,
  actor: { id: 8, name: 'Ben Ito' },
  created_at: '2026-12-17T09:00:00Z',
}

describe('DefectHistory', () => {
  beforeEach(() => fetchMock.mockReset())

  it('shows who, when, reason, in the API order', async () => {
    fetchMock.mockResolvedValue([newer, older])
    render(<DefectHistory defectId={1} />)
    const rows = await screen.findAllByRole('row')
    expect(within(rows[1]).getByText('Asha Rao')).toBeInTheDocument()
    expect(within(rows[1]).getByText('Cannot reproduce')).toBeInTheDocument()
    expect(rows[1]).toHaveTextContent('Rejected')
    expect(rows[2]).toHaveTextContent('Low')
    expect(rows[2]).toHaveTextContent('Ben Ito')
    expect(rows[1].querySelector('time')).toHaveAttribute('datetime', newer.created_at)
  })

  it('shows no entries without access', async () => {
    fetchMock.mockRejectedValueOnce(new HistoryAccessError())
    render(<DefectHistory defectId={1} />)
    expect(await screen.findByText(/do not have access/i)).toBeInTheDocument()
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('shows the empty state', async () => {
    fetchMock.mockResolvedValue([])
    render(<DefectHistory defectId={1} />)
    expect(await screen.findByText('No changes recorded yet.')).toBeInTheDocument()
  })

  it('shows the error state and retries', async () => {
    fetchMock.mockRejectedValueOnce(new HistoryLoadError())
    fetchMock.mockResolvedValueOnce([older])
    render(<DefectHistory defectId={1} />)
    fireEvent.click(await screen.findByRole('button', { name: /try again/i }))
    expect(await screen.findByText('Ben Ito')).toBeInTheDocument()
  })
})
