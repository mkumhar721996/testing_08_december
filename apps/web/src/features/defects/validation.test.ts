import { describe, it, expect } from 'vitest'
import { checkFile, validateTitle, validateDescription, formatSize } from './validation'

const MB10 = 10 * 1024 * 1024
const ok = { name: 'a.log', size: 1 }

describe('checkFile', () => {
  it('rejects a file type that is not PNG, JPG, PDF, plain-text or log', () => {
    expect(checkFile({ name: 'installer.exe', size: 1 }, 0)).toMatch(
      /PNG, JPG, PDF, plain-text or log/,
    )
  })
  it.each(['a.png', 'a.JPG', 'a.jpeg', 'a.pdf', 'a.txt', 'a.log'])('accepts %s', (name) => {
    expect(checkFile({ name, size: 1 }, 0)).toBeNull()
  })
  it('accepts a file of exactly 10 MB', () => {
    expect(checkFile({ name: 'a.log', size: MB10 }, 0)).toBeNull()
  })
  it('rejects a file over 10 MB', () => {
    expect(checkFile({ name: 'a.log', size: MB10 + 1 }, 0)).toMatch(/10 MB/)
  })
  it('accepts a fifth file', () => {
    expect(checkFile(ok, 4)).toBeNull()
  })
  it('rejects a sixth file', () => {
    expect(checkFile(ok, 5)).toMatch(/up to 5 files/)
  })
})

describe('validateTitle', () => {
  it('accepts 255 characters', () => expect(validateTitle('t'.repeat(255))).toBeNull())
  it('rejects 256 characters', () => expect(validateTitle('t'.repeat(256))).toMatch(/255/))
  it('rejects a blank title', () => expect(validateTitle('  ')).toMatch(/Enter a title/))
})

describe('validateDescription', () => {
  it('accepts 10,000 characters', () => expect(validateDescription('d'.repeat(10000))).toBeNull())
  it('rejects 10,001 characters', () =>
    expect(validateDescription('d'.repeat(10001))).toMatch(/10,000/))
  it('rejects a blank description', () => expect(validateDescription('')).toMatch(/Describe/))
})

describe('formatSize', () => {
  it('formats MB and KB', () => {
    expect(formatSize(MB10)).toBe('10 MB')
    expect(formatSize(2048)).toBe('2 KB')
  })
})
