import { describe, it, expect } from 'vitest'
import { formatDue, formatRange } from './formatDue'

describe('formatDue', () => {
  it('formats days after the start date', () => {
    expect(formatDue(0)).toBe('0 days after start date')
    expect(formatDue(1)).toBe('1 day after start date')
    expect(formatDue(7)).toBe('7 days after start date')
  })

  it('formats a range of due dates', () => {
    expect(formatRange(0, 30)).toBe('0–30 days after start')
    expect(formatRange(1, 1)).toBe('1 day after start')
    expect(formatRange(3, 3)).toBe('3 days after start')
    expect(formatRange(null, null)).toBe('No tasks')
  })
})
