import type { Draft, DraftErrors } from './validate'

export type TemplateTask = { title: string; daysAfterStart: number }
export type Template = {
  id: number
  name: string
  updatedAt: string
  tasks: TemplateTask[]
}
export type TemplateSummary = {
  id: number
  name: string
  taskCount: number
  minDays: number | null
  maxDays: number | null
  updatedAt: string
}

/** A 422 from the API, mapped onto the editor's per-field errors. */
export class ApiValidationError extends Error {
  constructor(public errors: DraftErrors) {
    super('Template not saved')
  }
}

const BASE = '/api/onboarding-templates'

type TemplateDto = {
  id: number
  name: string
  updated_at: string
  tasks: { title: string; days_after_start: number }[]
}
type SummaryDto = {
  id: number
  name: string
  task_count: number
  min_days: number | null
  max_days: number | null
  updated_at: string
}

const toTemplate = (d: TemplateDto): Template => ({
  id: d.id,
  name: d.name,
  updatedAt: d.updated_at,
  tasks: d.tasks.map((t) => ({ title: t.title, daysAfterStart: t.days_after_start })),
})

async function request(url: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(url, init)
  if (!res.ok && res.status !== 422) throw new Error(`Request failed: ${res.status}`)
  return res
}

function mapValidation(detail: { loc: (string | number)[] }[]): DraftErrors {
  const errors: DraftErrors = {}
  for (const { loc } of detail) {
    const field = loc[loc.length - 1]
    if (loc[1] === 'tasks' && typeof loc[2] === 'number') {
      const row = ((errors.tasks ??= {})[loc[2]] ??= {})
      if (field === 'title') row.title = 'Enter a task name.'
      else row.days = 'Use a whole number of days, 0 or more.'
    } else if (loc[1] === 'tasks') {
      errors.list = 'Add at least one task.'
    } else {
      errors.name = 'Enter a name for the template.'
    }
  }
  return errors
}

const toBody = (draft: Draft) =>
  JSON.stringify({
    name: draft.name.trim(),
    tasks: draft.tasks.map((t) => ({ title: t.title.trim(), days_after_start: Number(t.days) })),
  })

async function save(url: string, method: 'POST' | 'PUT', draft: Draft): Promise<Template> {
  const res = await request(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: toBody(draft),
  })
  if (res.status === 422) {
    throw new ApiValidationError(mapValidation((await res.json()).detail))
  }
  return toTemplate(await res.json())
}

export async function listTemplates(): Promise<TemplateSummary[]> {
  const res = await request(BASE)
  return ((await res.json()) as SummaryDto[]).map((d) => ({
    id: d.id,
    name: d.name,
    taskCount: d.task_count,
    minDays: d.min_days,
    maxDays: d.max_days,
    updatedAt: d.updated_at,
  }))
}

export async function getTemplate(id: number): Promise<Template> {
  return toTemplate(await (await request(`${BASE}/${id}`)).json())
}

export const createTemplate = (draft: Draft) => save(BASE, 'POST', draft)

export const updateTemplate = (id: number, draft: Draft) => save(`${BASE}/${id}`, 'PUT', draft)

export async function deleteTemplate(id: number): Promise<void> {
  await request(`${BASE}/${id}`, { method: 'DELETE' })
}
