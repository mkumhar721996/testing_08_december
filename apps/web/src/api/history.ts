export type HistoryEntry = {
  id: number
  kind: 'field' | 'status'
  field: string
  old_value: string | null
  new_value: string | null
  reason: string | null
  actor: { id: number; name: string }
  created_at: string
}

export class HistoryAccessError extends Error {}
export class HistoryLoadError extends Error {}

export async function fetchDefectHistory(defectId: number): Promise<HistoryEntry[]> {
  let res: Response
  try {
    res = await fetch(`/defects/${defectId}/history`)
  } catch {
    throw new HistoryLoadError()
  }
  if (res.status === 404 || res.status === 403) throw new HistoryAccessError()
  if (!res.ok) throw new HistoryLoadError()
  return res.json()
}

export async function changeDefectStatus(
  defectId: number,
  status: string,
  reason?: string,
): Promise<void> {
  const res = await fetch(`/defects/${defectId}/status`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, reason: reason ?? null }),
  })
  if (res.status === 404 || res.status === 403) throw new HistoryAccessError()
  if (!res.ok) throw new HistoryLoadError()
}
