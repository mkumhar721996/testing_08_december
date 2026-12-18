const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export function formatDue(days: number): string {
  return `${plural(days, 'day')} after start date`
}

export function formatRange(min: number | null, max: number | null): string {
  if (min === null || max === null) return 'No tasks'
  return min === max ? `${plural(min, 'day')} after start` : `${min}–${max} days after start`
}

export function formatUpdated(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

export { plural }
