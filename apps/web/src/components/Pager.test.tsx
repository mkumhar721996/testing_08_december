import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import Pager from './Pager'

describe('Pager', () => {
  it('shows the range and disables Previous on the first page', () => {
    render(<Pager page={1} pageSize={20} total={21} onPage={() => {}} />)
    expect(screen.getByText('Showing 1–20 of 21 defects. Page 1 of 2.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled()
  })

  it('goes to the next page', () => {
    const onPage = vi.fn()
    render(<Pager page={1} pageSize={20} total={21} onPage={onPage} />)
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(onPage).toHaveBeenCalledWith(2)
  })

  it('disables Next on the last page and goes back with Previous', () => {
    const onPage = vi.fn()
    render(<Pager page={2} pageSize={20} total={21} onPage={onPage} />)
    expect(screen.getByText('Showing 21–21 of 21 defects. Page 2 of 2.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Previous' }))
    expect(onPage).toHaveBeenCalledWith(1)
  })
})
