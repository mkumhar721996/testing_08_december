const SEVERITY: Record<string, string> = {
  Critical: 'badge badge-danger',
  High: 'badge badge-warning',
  Medium: 'badge badge-info',
  Low: 'badge',
}

const STATUS: Record<string, string> = {
  Open: 'badge',
  'In progress': 'badge badge-info',
  Resolved: 'badge badge-success',
  Closed: 'badge',
  Rejected: 'badge badge-danger',
}

export function SeverityBadge({ severity }: { severity: string }) {
  return <span className={SEVERITY[severity] ?? 'badge'}>{severity}</span>
}

export function StatusBadge({ status }: { status: string }) {
  return <span className={STATUS[status] ?? 'badge'}>{status}</span>
}
