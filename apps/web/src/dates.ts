const DAY_MS = 24 * 60 * 60 * 1000

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

/** Parse "2027-01-11" or a full timestamp into a local date. */
export function toDate(value: string): Date {
  return value.length === 10 ? new Date(`${value}T00:00:00`) : new Date(value)
}

export function fullDate(value: string): string {
  return toDate(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Relative within a week ("Tomorrow"), absolute after it ("18 Dec" or "11 Jan 2027"). */
export function friendlyDate(value: string, now: Date = new Date()): string {
  const date = toDate(value)
  const days = Math.round((startOfDay(date).getTime() - startOfDay(now).getTime()) / DAY_MS)
  if (days === 0) return 'today'
  if (days === 1) return 'tomorrow'
  if (days === -1) return 'yesterday'
  if (days > 1 && days <= 7) return `in ${days} days`
  if (days < -1 && days >= -7) return `${-days} days ago`
  const sameYear = date.getFullYear() === now.getFullYear()
  return date.toLocaleDateString('en-GB', sameYear ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' })
}
