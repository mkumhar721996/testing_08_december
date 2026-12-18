import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ApiError, createEmployee, listEmployees, type EmployeeSummary } from '../api'
import { Icon } from './AppShell'

type Field = 'name' | 'work_email' | 'job_title' | 'manager_id' | 'start_date'
type Values = Record<Field, string>
type Errors = Partial<Record<Field, string>>
type SubmitAction = { id: 'create-and-start' | 'create'; label: string; startOnboarding: boolean; variant: string }

const FIELD_ORDER: Field[] = ['name', 'work_email', 'job_title', 'manager_id', 'start_date']
const INPUT_ID: Record<Field, string> = {
  name: 'f-name',
  work_email: 'f-email',
  job_title: 'f-title',
  manager_id: 'f-manager',
  start_date: 'f-start',
}
const DUPLICATE_MESSAGE = 'This work email already belongs to another employee. Check the address, or use a different one.'

const ACTIONS: SubmitAction[] = [
  { id: 'create-and-start', label: 'Create record and start onboarding', startOnboarding: true, variant: 'btn-primary' },
  { id: 'create', label: 'Create record', startOnboarding: false, variant: 'btn-secondary' },
]

const EMPTY: Values = { name: '', work_email: '', job_title: '', manager_id: '', start_date: '' }

function validate(values: Values): Errors {
  const errors: Errors = {}
  if (!values.name.trim()) errors.name = "Enter the new hire's full name."
  if (!values.work_email.trim()) errors.work_email = 'Enter a work email.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.work_email.trim()))
    errors.work_email = 'Enter an email address like name@company.com.'
  if (!values.job_title.trim()) errors.job_title = 'Enter a job title.'
  if (!values.manager_id) errors.manager_id = 'Choose a manager.'
  if (!values.start_date) errors.start_date = 'Choose a start date.'
  return errors
}

function serverErrors(error: unknown): Errors | null {
  if (!(error instanceof ApiError) || error.status !== 422) return null
  const errors: Errors = {}
  for (const issue of error.issues) {
    const field = issue.loc[issue.loc.length - 1] as Field
    if (!FIELD_ORDER.includes(field)) continue
    errors[field] = issue.type === 'duplicate_work_email' ? DUPLICATE_MESSAGE : issue.msg
  }
  return Object.keys(errors).length ? errors : null
}

export default function RegisterHireForm({ onToast }: { onToast?: (message: string) => void }) {
  const [values, setValues] = useState<Values>(EMPTY)
  const [errors, setErrors] = useState<Errors>({})
  const [failure, setFailure] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState<SubmitAction['id'] | null>(null)
  const [managers, setManagers] = useState<EmployeeSummary[]>([])
  const [managersState, setManagersState] = useState<'loading' | 'ready' | 'failed'>('loading')

  const loadManagers = useCallback(() => {
    setManagersState('loading')
    listEmployees()
      .then((list) => {
        setManagers(list)
        setManagersState('ready')
      })
      .catch(() => setManagersState('failed'))
  }, [])

  useEffect(loadManagers, [loadManagers])

  const problems = Object.keys(errors).length

  function focusFirst(found: Errors) {
    const first = FIELD_ORDER.find((field) => found[field])
    if (first) document.getElementById(INPUT_ID[first])?.focus()
  }

  async function submit(event: FormEvent, action: SubmitAction) {
    event.preventDefault()
    setFailure(null)
    const found = validate(values)
    setErrors(found)
    if (Object.keys(found).length) {
      focusFirst(found)
      return
    }
    setSubmitting(action.id)
    try {
      const employee = await createEmployee({
        name: values.name.trim(),
        work_email: values.work_email.trim(),
        job_title: values.job_title.trim(),
        manager_id: Number(values.manager_id),
        start_date: values.start_date,
        start_onboarding: action.startOnboarding,
      })
      onToast?.(action.startOnboarding ? 'Record created and onboarding started' : 'Record created')
      window.location.hash = `#/new-hires/${employee.id}`
    } catch (error) {
      const fromServer = serverErrors(error)
      if (fromServer) {
        setErrors(fromServer)
        focusFirst(fromServer)
      } else {
        setErrors({})
        setFailure('The record was not created. Try again in a moment.')
      }
    } finally {
      setSubmitting(null)
    }
  }

  function bind(field: Field) {
    return {
      value: values[field],
      onChange: (e: { target: { value: string } }) => setValues((v) => ({ ...v, [field]: e.target.value })),
      'aria-invalid': errors[field] ? (true as const) : undefined,
    }
  }

  function describedBy(field: Field, hint?: string) {
    return [hint, errors[field] ? `${INPUT_ID[field]}-err` : undefined].filter(Boolean).join(' ') || undefined
  }

  const fieldError = (field: Field) =>
    errors[field] ? (
      <div className="field-error" id={`${INPUT_ID[field]}-err`}>
        {errors[field]}
      </div>
    ) : null

  return (
    <div className="page">
      <nav aria-label="Breadcrumb">
        <ol className="breadcrumb">
          <li>
            <a href="#/new-hires/new">New hires</a>
          </li>
          <li aria-current="page">Register new hire</li>
        </ol>
      </nav>
      <div className="page-header">
        <div className="page-title">
          <h1>Register new hire</h1>
          <span className="text-muted">Create the record, then start onboarding when you are ready to assign tasks.</span>
        </div>
      </div>
      <div className="page-body form-page">
        <form className="stack stack-lg" noValidate onSubmit={(e) => submit(e, ACTIONS[1])}>
          {(problems > 0 || failure) && (
            <div className="alert alert-danger" role="alert">
              <div className="stack stack-sm">
                <strong>Record not created</strong>
                <span>
                  {failure ??
                    `Fix ${problems} ${problems === 1 ? 'problem' : 'problems'} below. What you typed is kept, and no new hire record was created.`}
                </span>
              </div>
            </div>
          )}
          <div className="field">
            <label htmlFor="f-name">Full name</label>
            <input className={`input${errors.name ? ' is-invalid' : ''}`} id="f-name" type="text" autoComplete="off" aria-describedby={describedBy('name')} {...bind('name')} />
            {fieldError('name')}
          </div>
          <div className="field">
            <label htmlFor="f-email">Work email</label>
            <input className={`input${errors.work_email ? ' is-invalid' : ''}`} id="f-email" type="email" autoComplete="off" aria-describedby={describedBy('work_email', 'f-email-hint')} {...bind('work_email')} />
            <div className="field-hint" id="f-email-hint">
              Each employee has one work email. It must not belong to another employee.
            </div>
            {fieldError('work_email')}
          </div>
          <div className="field">
            <label htmlFor="f-title">Job title</label>
            <input className={`input${errors.job_title ? ' is-invalid' : ''}`} id="f-title" type="text" autoComplete="off" aria-describedby={describedBy('job_title')} {...bind('job_title')} />
            {fieldError('job_title')}
          </div>
          <div className="field">
            <label htmlFor="f-manager">Manager</label>
            <select className={`select${errors.manager_id ? ' is-invalid' : ''}`} id="f-manager" disabled={managersState === 'loading'} aria-describedby={describedBy('manager_id')} {...bind('manager_id')}>
              <option value="">Choose a manager</option>
              {managers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}, {m.job_title}
                </option>
              ))}
            </select>
            {fieldError('manager_id')}
            {managersState === 'failed' && (
              <div className="alert alert-danger" role="alert">
                <span>We could not load the list of managers.</span>
                <button className="btn btn-secondary" type="button" onClick={loadManagers}>
                  Try again
                </button>
              </div>
            )}
          </div>
          <div className="field">
            <label htmlFor="f-start">Start date</label>
            <input className={`input${errors.start_date ? ' is-invalid' : ''}`} id="f-start" type="date" aria-describedby={describedBy('start_date')} {...bind('start_date')} />
            {fieldError('start_date')}
          </div>
          <div className="alert alert-info">
            <Icon name="user" />
            <span>Tasks can be assigned to a hire only after onboarding has started. You can start it now or later from the hire's record.</span>
          </div>
          <div className="cluster">
            {ACTIONS.map((action) => (
              <button key={action.id} className={`btn ${action.variant}`} type={action.startOnboarding ? 'button' : 'submit'} disabled={submitting !== null} onClick={(e) => submit(e, action)}>
                {submitting === action.id ? 'Creating…' : action.label}
              </button>
            ))}
            <button className="btn btn-ghost" type="button" onClick={() => setValues(EMPTY)}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
