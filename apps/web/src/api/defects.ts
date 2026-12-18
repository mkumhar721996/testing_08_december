export type Project = { id: string; name: string }
export type Person = { id: string; display_name: string }
export type LoggedDefect = {
  id: string
  project: Project
  title: string
  severity: string
  reporter: Person
  priority: string | null
  attachment_count: number
  created_at: string
}
export type FieldError = { field: string; message: string }

export type LogDefectResult =
  | { kind: 'logged'; defect: LoggedDefect }
  | { kind: 'invalid'; errors: FieldError[] }
  | { kind: 'not-member' }
  | { kind: 'failed' }

const BASE = import.meta.env.VITE_API_URL ?? ''

// Temporary until sign-in exists: the Core API reads this header only when API_ALLOW_HEADER_AUTH is set.
function headers(): Record<string, string> {
  const id = import.meta.env.VITE_DEV_USER_ID
  return id ? { 'X-User-Id': id } : {}
}

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { headers: headers() })
  if (!res.ok) throw new Error(`GET ${path} failed with ${res.status}`)
  return res.json()
}

export const fetchProjects = () => getJson<Project[]>('/projects')
export const fetchMe = () => getJson<Person>('/me')

export async function logDefect(projectId: string, form: FormData): Promise<LogDefectResult> {
  try {
    const res = await fetch(`${BASE}/projects/${encodeURIComponent(projectId)}/defects`, {
      method: 'POST',
      headers: headers(),
      body: form,
    })
    if (res.status === 201) return { kind: 'logged', defect: await res.json() }
    if (res.status === 403) return { kind: 'not-member' }
    if (res.status === 422) return { kind: 'invalid', errors: (await res.json()).errors }
    return { kind: 'failed' }
  } catch {
    return { kind: 'failed' }
  }
}
