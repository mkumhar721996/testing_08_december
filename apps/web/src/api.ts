export type Employee = {
  id: number
  name: string
  work_email: string
  job_title: string
  manager_id: number | null
  start_date: string
  onboarding_started_at: string | null
}

export type EmployeeSummary = { id: number; name: string; job_title: string }

export type Task = { id: number; employee_id: number; title: string }

export type NewEmployee = {
  name: string
  work_email: string
  job_title: string
  manager_id: number
  start_date: string
  start_onboarding: boolean
}

type FieldIssue = { loc: (string | number)[]; msg: string; type: string }

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly issues: FieldIssue[],
    message: string,
  ) {
    super(message)
  }
}

// The browser only ever talks to the Core API (ADR-0001); the dev server proxies /api.
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json' },
  })
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    const detail = body?.detail
    throw new ApiError(
      response.status,
      Array.isArray(detail) ? detail : [],
      typeof detail === 'string' ? detail : 'Request failed',
    )
  }
  return response.json() as Promise<T>
}

const post = (path: string, body?: unknown) =>
  ({ method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) }) as const

export const listEmployees = () => request<EmployeeSummary[]>('/employees')
export const createEmployee = (data: NewEmployee) => request<Employee>('/employees', post('', data))
export const getEmployee = (id: number) => request<Employee>(`/employees/${id}`)
export const startOnboarding = (id: number) =>
  request<Employee>(`/employees/${id}/onboarding/start`, post(''))
export const listTasks = (id: number) => request<Task[]>(`/employees/${id}/tasks`)
export const assignTask = (id: number, title: string) =>
  request<Task>(`/employees/${id}/tasks`, post('', { title }))
