export type Project = { id: number; name: string }
export type PersonRef = { id: number; name: string }

export type DefectSummary = {
  id: number
  key: string
  title: string
  severity: string
  status: string
  reporter: PersonRef
  assignee: PersonRef | null
  created_at: string
}

export type DefectDetail = DefectSummary & {
  description: string
  priority: string | null
  steps_to_reproduce: string | null
  environment: string | null
  project: Project
  attachments: { id: number; filename: string; size_bytes: number }[]
}

export type DefectPage = {
  items: DefectSummary[]
  page: number
  page_size: number
  total: number
  total_pages: number
}

export class ApiError extends Error {
  status: number
  constructor(status: number) {
    super(`API request failed with status ${status}`)
    this.status = status
  }
}

async function get<T>(path: string): Promise<T> {
  const token = localStorage.getItem('auth_token')
  const response = await fetch(`/api${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!response.ok) throw new ApiError(response.status)
  return (await response.json()) as T
}

export const listProjects = () => get<Project[]>('/projects')
export const listDefects = (projectId: number, page: number) =>
  get<DefectPage>(`/projects/${projectId}/defects?page=${page}`)
export const getDefect = (id: number) => get<DefectDetail>(`/defects/${id}`)
