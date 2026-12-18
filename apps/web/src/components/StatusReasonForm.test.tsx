import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import StatusReasonForm from './StatusReasonForm'
import * as api from '../api/history'

vi.mock('../api/history', async (orig) => ({
  ...(await orig<typeof import('../api/history')>()),
  changeDefectStatus: vi.fn(),
}))

const changeMock = vi.mocked(api.changeDefectStatus)

describe('StatusReasonForm', () => {
  beforeEach(() => changeMock.mockReset())

  it.each(['Rejected', 'Reopened'])('does not submit %s without a reason', (s) => {
    const change = vi.fn()
    render(<StatusReasonForm defectId={1} targetStatus={s} onChange={change} />)
    fireEvent.change(screen.getByLabelText('Reason'), { target: { value: '   ' } })
    fireEvent.click(screen.getByRole('button', { name: /^(reject|reopen)/i }))
    expect(change).not.toHaveBeenCalled()
    expect(changeMock).not.toHaveBeenCalled()
    expect(screen.getByText(/enter a reason/i)).toBeInTheDocument()
  })

  it('submits with a reason', async () => {
    changeMock.mockResolvedValue()
    const change = vi.fn()
    render(<StatusReasonForm defectId={1} targetStatus="Rejected" onChange={change} />)
    fireEvent.change(screen.getByLabelText('Reason'), { target: { value: 'Cannot reproduce' } })
    fireEvent.click(screen.getByRole('button', { name: /reject/i }))
    await waitFor(() => expect(change).toHaveBeenCalled())
    expect(changeMock).toHaveBeenCalledWith(1, 'Rejected', 'Cannot reproduce')
  })
})
