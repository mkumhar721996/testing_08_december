const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** The API sends UTC timestamps; a value without a zone is read as UTC. */
export function parseTimestamp(value: string): Date {
  return new Date(/(Z|[+-]\d\d:\d\d)$/.test(value) ? value : `${value}Z`)
}

export function relativeTime(date: Date, now = new Date()): string {
  const hours = (now.getTime() - date.getTime()) / 3_600_000
  if (hours < 24) return 'Today'
  if (hours < 48) return 'Yesterday'
  if (hours < 168) return `${Math.floor(hours / 24)} days ago`
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`
}

export function fullDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}, ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function fileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, '')} MB`
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}
