import { useEffect, useRef, useState, type FormEvent } from 'react'
import Icon from '../components/Icon'
import {
  ApiValidationError,
  createTemplate,
  getTemplate,
  updateTemplate,
} from './api'
import { countProblems, validateDraft, type Draft, type DraftErrors } from './validate'
import { plural } from './formatDue'

type Props = {
  id?: number
  onSaved: (id: number) => void
  onCancel: () => void
}

const blankTask = { title: '', days: '' }

export default function TemplateEditor({ id, onSaved, onCancel }: Props) {
  const [draft, setDraft] = useState<Draft>({ name: '', tasks: [{ ...blankTask }] })
  const [errors, setErrors] = useState<DraftErrors>({})
  const [loaded, setLoaded] = useState(id === undefined)
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const formRef = useRef<HTMLFormElement>(null)
  const focusInvalid = useRef(false)
  const focusLast = useRef(false)

  useEffect(() => {
    if (id === undefined) return
    getTemplate(id).then(
      (t) => {
        setDraft({
          name: t.name,
          tasks: t.tasks.map((x) => ({ title: x.title, days: String(x.daysAfterStart) })),
        })
        setLoaded(true)
      },
      () => setLoadFailed(true),
    )
  }, [id, attempt])

  useEffect(() => {
    if (focusInvalid.current) {
      focusInvalid.current = false
      formRef.current?.querySelector<HTMLElement>('.is-invalid')?.focus()
    }
    if (focusLast.current) {
      focusLast.current = false
      const inputs = formRef.current?.querySelectorAll<HTMLElement>('[data-field=title]')
      inputs?.[inputs.length - 1]?.focus()
    }
  })

  const setTask = (i: number, patch: Partial<typeof blankTask>) =>
    setDraft((d) => ({ ...d, tasks: d.tasks.map((t, j) => (j === i ? { ...t, ...patch } : t)) }))

  const problems = countProblems(errors)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const found = validateDraft(draft)
    setErrors(found)
    setSaveFailed(false)
    if (countProblems(found)) {
      focusInvalid.current = true
      return
    }
    setSaving(true)
    try {
      const saved = id === undefined ? await createTemplate(draft) : await updateTemplate(id, draft)
      onSaved(saved.id)
    } catch (err) {
      if (err instanceof ApiValidationError) {
        setErrors(err.errors)
        focusInvalid.current = true
      } else {
        setSaveFailed(true)
      }
      setSaving(false)
    }
  }

  const title = id === undefined ? 'Create template' : 'Edit template'

  return (
    <div className="page">
      <nav aria-label="Breadcrumb">
        <ol className="breadcrumb">
          <li>
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault()
                onCancel()
              }}
            >
              Onboarding templates
            </a>
          </li>
          <li aria-current="page">{title}</li>
        </ol>
      </nav>
      <div className="page-header">
        <div className="page-title">
          <h1>{title}</h1>
          <span className="text-muted">
            Due dates count days after the hire&apos;s start date. 0 means the start date itself.
          </span>
        </div>
      </div>
      <div className="page-body form-page">
        {loadFailed ? (
          <div className="alert alert-danger" role="alert">
            <div className="stack stack-sm">
              <strong>Template could not be loaded</strong>
              <span>Check your connection and try again.</span>
              <div className="cluster">
                <button
                  className="btn btn-secondary"
                  type="button"
                  onClick={() => {
                    setLoadFailed(false)
                    setAttempt((n) => n + 1)
                  }}
                >
                  Retry
                </button>
                <button className="btn btn-ghost" type="button" onClick={onCancel}>
                  Back to templates
                </button>
              </div>
            </div>
          </div>
        ) : !loaded ? (
          <div className="stack stack-sm" aria-busy="true">
            <span className="text-muted" role="status">
              Loading template…
            </span>
            <span className="skeleton" />
            <span className="skeleton" />
          </div>
        ) : (
          <form ref={formRef} className="stack stack-lg" noValidate onSubmit={submit}>
            {(problems > 0 || saveFailed) && (
              <div className="alert alert-danger" role="alert">
                <div className="stack stack-sm">
                  <strong>Template not saved</strong>
                  <span>
                    {problems > 0
                      ? `Fix ${plural(problems, 'problem')} below. What you typed is kept.`
                      : 'The template could not be saved. Your changes are kept. Try again in a moment.'}
                  </span>
                </div>
              </div>
            )}
            <div className="field">
              <label htmlFor="e-name">Template name</label>
              <input
                className={`input${errors.name ? ' is-invalid' : ''}`}
                id="e-name"
                type="text"
                autoComplete="off"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={errors.name ? 'e-name-err' : undefined}
              />
              {errors.name && (
                <div className="field-error" id="e-name-err">
                  {errors.name}
                </div>
              )}
            </div>
            <fieldset className="stack stack-sm fieldset-plain">
              <legend className="field-label">Tasks</legend>
              <ul className="task-list">
                {draft.tasks.map((task, i) => {
                  const err = errors.tasks?.[i] ?? {}
                  return (
                    <li className="task-row" key={i}>
                      <div className="field">
                        <label htmlFor={`ti${i}`}>Task {i + 1}</label>
                        <input
                          className={`input${err.title ? ' is-invalid' : ''}`}
                          id={`ti${i}`}
                          data-field="title"
                          type="text"
                          value={task.title}
                          onChange={(e) => setTask(i, { title: e.target.value })}
                          aria-invalid={err.title ? true : undefined}
                          aria-describedby={err.title ? `te${i}` : undefined}
                        />
                        {err.title && (
                          <div className="field-error" id={`te${i}`}>
                            {err.title}
                          </div>
                        )}
                      </div>
                      <div className="field days">
                        <label htmlFor={`di${i}`}>Days after start date</label>
                        <input
                          className={`input${err.days ? ' is-invalid' : ''}`}
                          id={`di${i}`}
                          type="text"
                          inputMode="numeric"
                          value={task.days}
                          onChange={(e) => setTask(i, { days: e.target.value })}
                          aria-invalid={err.days ? true : undefined}
                          aria-describedby={err.days ? `de${i}` : `dh${i}`}
                        />
                        {err.days ? (
                          <div className="field-error" id={`de${i}`}>
                            {err.days}
                          </div>
                        ) : (
                          <div className="field-hint" id={`dh${i}`}>
                            0 or more, whole days
                          </div>
                        )}
                      </div>
                      <button
                        className="btn btn-ghost btn-icon"
                        type="button"
                        aria-label={`Remove task ${i + 1}`}
                        onClick={() =>
                          setDraft((d) => ({ ...d, tasks: d.tasks.filter((_, j) => j !== i) }))
                        }
                      >
                        <Icon name="trash" />
                      </button>
                    </li>
                  )
                })}
              </ul>
              {errors.list && <div className="field-error">{errors.list}</div>}
              <div>
                <button
                  className="btn btn-secondary"
                  type="button"
                  onClick={() => {
                    focusLast.current = true
                    setDraft((d) => ({ ...d, tasks: [...d.tasks, { ...blankTask }] }))
                  }}
                >
                  <Icon name="plus" />
                  Add task
                </button>
              </div>
            </fieldset>
            <div className="alert alert-info">
              <Icon name="user" />
              <span>
                Changes apply to hires you assign this template to from now on. Tasks already
                assigned to a hire stay as they are.
              </span>
            </div>
            <div className="cluster">
              <button className="btn btn-primary" type="submit" disabled={saving}>
                {saving ? 'Saving…' : 'Save template'}
              </button>
              <button className="btn btn-ghost" type="button" onClick={onCancel}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
