export type Comment = {
  id: string
  author_id: string
  author_name: string
  body: string
  created_at: string
}

export class ApiError extends Error {
  constructor(readonly status: number) {
    super(`Request failed with status ${status}`)
  }
}

const url = (defectId: string) => `/defects/${encodeURIComponent(defectId)}/comments`

export async function listComments(defectId: string): Promise<Comment[]> {
  const res = await fetch(url(defectId))
  if (!res.ok) throw new ApiError(res.status)
  return res.json()
}

export async function addComment(defectId: string, body: string): Promise<Comment> {
  const res = await fetch(url(defectId), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ body }),
  })
  if (!res.ok) throw new ApiError(res.status)
  return res.json()
}
