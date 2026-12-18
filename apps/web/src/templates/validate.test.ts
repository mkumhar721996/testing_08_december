import { describe, it, expect } from 'vitest'
import { validateDraft, type Draft } from './validate'

const draftWithDays = (days: string): Draft => ({
  name: 'General',
  tasks: [{ title: 'Sign contract', days }],
})

describe('validateDraft', () => {
  it('requires the number of days', () => {
    expect(validateDraft(draftWithDays('')).tasks?.[0].days).toBe(
      'Enter the number of days after the start date.',
    )
  })

  it('rejects negative days', () => {
    expect(validateDraft(draftWithDays('-1')).tasks?.[0].days).toBe(
      'Use 0 or more. A task cannot be due before the start date.',
    )
  })

  it('rejects fractional days', () => {
    expect(validateDraft(draftWithDays('1.5')).tasks?.[0].days).toBe(
      '1.5 is not a whole number. Use 1 or 2, not 1.5.',
    )
  })

  it('rejects non-numeric days', () => {
    expect(validateDraft(draftWithDays('abc')).tasks?.[0].days).toBe(
      'Use a whole number of days, for example 3.',
    )
  })

  it('accepts 0 and positive whole days', () => {
    expect(validateDraft(draftWithDays('0'))).toEqual({})
    expect(validateDraft(draftWithDays(' 12 '))).toEqual({})
  })

  it('requires a name, a task title and at least one task', () => {
    expect(validateDraft({ name: ' ', tasks: [{ title: '', days: '1' }] })).toEqual({
      name: 'Enter a name for the template.',
      tasks: { 0: { title: 'Enter a task name.' } },
    })
    expect(validateDraft({ name: 'A', tasks: [] })).toEqual({ list: 'Add at least one task.' })
  })
})
