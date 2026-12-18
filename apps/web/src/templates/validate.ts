export type DraftTask = { title: string; days: string }
export type Draft = { name: string; tasks: DraftTask[] }
export type TaskErrors = { title?: string; days?: string }
export type DraftErrors = {
  name?: string
  list?: string
  tasks?: Record<number, TaskErrors>
}

export function dayError(value: string): string {
  const v = value.trim()
  if (v === '') return 'Enter the number of days after the start date.'
  if (!/^-?\d+(\.\d+)?$/.test(v)) return 'Use a whole number of days, for example 3.'
  if (v.includes('.')) return `${v} is not a whole number. Use 1 or 2, not 1.5.`
  if (Number(v) < 0) return 'Use 0 or more. A task cannot be due before the start date.'
  if (Number(v) > 36500) return 'Use 36500 or fewer days.'
  return ''
}

/** Same rules as the API; the server stays the authority. */
export function validateDraft(draft: Draft): DraftErrors {
  const errors: DraftErrors = {}
  if (!draft.name.trim()) errors.name = 'Enter a name for the template.'
  if (draft.tasks.length === 0) errors.list = 'Add at least one task.'
  const tasks: Record<number, TaskErrors> = {}
  draft.tasks.forEach((task, i) => {
    const e: TaskErrors = {}
    if (!task.title.trim()) e.title = 'Enter a task name.'
    const days = dayError(task.days)
    if (days) e.days = days
    if (e.title || e.days) tasks[i] = e
  })
  if (Object.keys(tasks).length) errors.tasks = tasks
  return errors
}

export function countProblems(errors: DraftErrors): number {
  const rows = Object.values(errors.tasks ?? {})
  return (
    (errors.name ? 1 : 0) +
    (errors.list ? 1 : 0) +
    rows.reduce((n, r) => n + (r.title ? 1 : 0) + (r.days ? 1 : 0), 0)
  )
}
