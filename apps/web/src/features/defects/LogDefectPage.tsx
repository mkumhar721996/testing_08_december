import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import Icon from '../../components/Icon'
import { fetchMe, fetchProjects, logDefect } from '../../api/defects'
import type { LoggedDefect, Person, Project } from '../../api/defects'
import AttachmentPicker from './AttachmentPicker'
import LoggedConfirmation from './LoggedConfirmation'
import SeverityGroup from './SeverityGroup'
import { MAX_DESCRIPTION, MAX_TITLE, validateDescription, validateTitle } from './validation'
import './defect-form.css'

type Status = 'loading' | 'load-failed' | 'ready' | 'submitting' | 'logged'
type Banner = 'network' | 'not-member' | null
type Errors = Partial<Record<'project' | 'title' | 'description' | 'severity' | 'files', string>>

const EMPTY = { project: '', title: '', description: '', severity: '', steps: '', environment: '' }

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function Counter({ length, max }: { length: number; max: number }) {
  return (
    <span className={`counter${length > max ? ' is-over' : ''}`} aria-live="polite">
      {length.toLocaleString('en-US')} / {max.toLocaleString('en-US')}
    </span>
  )
}

function ErrorSummary({ messages }: { messages: string[] }) {
  return (
    <div className="alert alert-danger" role="alert">
      <Icon name="flag" />
      <div>
        <strong>Your defect isn't logged yet.</strong> Fix {messages.length === 1 ? 'this' : `these ${messages.length}`}{' '}
        {messages.length === 1 ? 'thing' : 'things'} and log it again. Everything you typed is kept.
        <ul className="summary-list">
          {messages.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export default function LogDefectPage() {
  const [status, setStatus] = useState<Status>('loading')
  const [projects, setProjects] = useState<Project[]>([])
  const [me, setMe] = useState<Person | null>(null)
  const [values, setValues] = useState(EMPTY)
  const [files, setFiles] = useState<File[]>([])
  const [attempted, setAttempted] = useState(false)
  const [serverErrors, setServerErrors] = useState<Errors>({})
  const [banner, setBanner] = useState<Banner>(null)
  const [logged, setLogged] = useState<LoggedDefect | null>(null)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    Promise.all([fetchProjects(), fetchMe()])
      .then(([p, m]) => {
        setProjects(p)
        setMe(m)
        setStatus('ready')
      })
      .catch(() => setStatus('load-failed'))
  }, [])

  const set = (field: keyof typeof EMPTY) => (value: string) => {
    setValues((v) => ({ ...v, [field]: value }))
    setServerErrors((e) => ({ ...e, [field]: undefined }))
  }

  const titleError = validateTitle(values.title)
  const descriptionError = validateDescription(values.description)
  const clientErrors: Errors = {
    project: values.project ? undefined : 'Choose a project to log this defect in.',
    title: titleError ?? undefined,
    description: descriptionError ?? undefined,
    severity: values.severity ? undefined : 'Choose a severity.',
  }
  const projectName = projects.find((p) => p.id === values.project)?.name ?? 'that project'
  const shown = (field: keyof Errors): string | undefined => {
    if (serverErrors[field]) return serverErrors[field]
    const overLimit =
      (field === 'title' && values.title.length > MAX_TITLE) ||
      (field === 'description' && values.description.length > MAX_DESCRIPTION)
    return attempted || overLimit ? clientErrors[field] : undefined
  }
  const fields = ['project', 'title', 'description', 'severity'] as const
  const summary = fields.flatMap((f) => (shown(f) ? [shown(f)!] : []))

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBanner(null)
    setAttempted(true)
    if (fields.some((f) => clientErrors[f])) {
      queueMicrotask(() =>
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], input[name=severity]')?.focus(),
      )
      return
    }
    const form = new FormData()
    form.append('title', values.title)
    form.append('description', values.description)
    form.append('severity', values.severity)
    if (values.steps) form.append('steps', values.steps)
    if (values.environment) form.append('environment', values.environment)
    files.forEach((f) => form.append('files', f))

    setStatus('submitting')
    const result = await logDefect(values.project, form)
    if (result.kind === 'logged') {
      setLogged(result.defect)
      setStatus('logged')
      return
    }
    setStatus('ready')
    if (result.kind === 'not-member') {
      setBanner('not-member')
      setServerErrors({ project: `${projectName} isn't one of your projects. Choose another project.` })
    } else if (result.kind === 'invalid') {
      const next: Errors = {}
      for (const err of result.errors) next[err.field as keyof Errors] ??= err.message
      setServerErrors(next)
    } else {
      setBanner('network')
    }
  }

  function reset() {
    setValues(EMPTY)
    setFiles([])
    setAttempted(false)
    setServerErrors({})
    setBanner(null)
    setLogged(null)
    setStatus('ready')
  }

  const invalid = (field: keyof Errors) => (shown(field) ? { 'aria-invalid': true } : {})

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-title">
          <h1>Log a defect</h1>
          <span className="field-hint">
            Give your team what they need to reproduce and fix it. Fields marked * are required:
            project, title, description and severity.
          </span>
        </div>
      </div>

      <div className="page-body form-page">
        {status === 'loading' && (
          <div className="stack" aria-busy="true" aria-label="Loading the defect form">
            <span className="skeleton skeleton-label" />
            <span className="skeleton skeleton-input" />
            <span className="skeleton skeleton-label" />
            <span className="skeleton skeleton-input" />
            <span className="skeleton skeleton-label" />
            <span className="skeleton skeleton-area" />
            <p className="field-hint">Loading your projects…</p>
          </div>
        )}

        {status === 'load-failed' && (
          <div className="alert alert-danger" role="alert">
            <Icon name="flag" />
            <div>
              <strong>We couldn't load your projects.</strong> Reload the page to try again.
            </div>
          </div>
        )}

        {status === 'logged' && logged && <LoggedConfirmation defect={logged} onLogAnother={reset} />}

        {(status === 'ready' || status === 'submitting') && projects.length === 0 && (
          <div className="empty-state">
            <h2>You're not in a project yet</h2>
            <p>Defects are logged in a project. Ask a Manager to add you to one.</p>
          </div>
        )}

        {(status === 'ready' || status === 'submitting') && projects.length > 0 && me && (
          <form ref={formRef} className="stack defect-form" noValidate onSubmit={onSubmit}>
            {banner === 'network' && (
              <div className="alert alert-danger" role="alert">
                <Icon name="flag" />
                <div>
                  <strong>We couldn't log your defect.</strong> The service didn't respond. Your
                  details are kept, so try again in a moment.
                </div>
              </div>
            )}
            {banner === 'not-member' && (
              <div className="alert alert-danger" role="alert">
                <Icon name="users" />
                <div>
                  <strong>You're not a member of {projectName}.</strong> Only project members can
                  log defects there. Ask a Manager to add you, or choose one of your projects.
                </div>
              </div>
            )}
            {attempted && summary.length > 0 && !banner && <ErrorSummary messages={summary} />}

            <section className="stack" aria-labelledby="sec-where">
              <h2 id="sec-where" className="section-title">
                Where it happened
              </h2>
              <div className="field">
                <label htmlFor="project">
                  Project <span className="req" aria-hidden="true">*</span>
                </label>
                <select
                  className="select"
                  id="project"
                  required
                  value={values.project}
                  onChange={(e) => set('project')(e.target.value)}
                  aria-describedby="project-hint e-project"
                  {...invalid('project')}
                >
                  <option value="">Choose a project</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <span className="field-hint" id="project-hint">
                  Only projects you are a member of are listed. The defect belongs to the project
                  you choose.
                </span>
                {shown('project') && (
                  <p className="field-error" id="e-project">
                    {shown('project')}
                  </p>
                )}
              </div>
              <div className="field">
                <span className="field-label" id="reporter-l">
                  Reporter
                </span>
                <div className="cluster" role="group" aria-labelledby="reporter-l">
                  <span className="avatar" aria-hidden="true">
                    {initials(me.display_name)}
                  </span>
                  <span>
                    <strong>{me.display_name}</strong> (you)
                  </span>
                </div>
                <span className="field-hint">Defects you log record you as the reporter.</span>
              </div>
            </section>

            <section className="form-section" aria-labelledby="sec-what">
              <h2 id="sec-what" className="section-title">
                What went wrong
              </h2>
              <div className="field">
                <div className="label-row">
                  <label htmlFor="title">
                    Title <span className="req" aria-hidden="true">*</span>
                  </label>
                  <Counter length={values.title.length} max={MAX_TITLE} />
                </div>
                <input
                  className="input"
                  id="title"
                  type="text"
                  autoComplete="off"
                  required
                  value={values.title}
                  onChange={(e) => set('title')(e.target.value)}
                  aria-describedby="e-title"
                  placeholder="Example: Checkout button does nothing after session timeout"
                  {...invalid('title')}
                />
                {shown('title') && (
                  <p className="field-error" id="e-title">
                    {shown('title')}
                  </p>
                )}
              </div>
              <div className="field">
                <div className="label-row">
                  <label htmlFor="description">
                    Description <span className="req" aria-hidden="true">*</span>
                  </label>
                  <Counter length={values.description.length} max={MAX_DESCRIPTION} />
                </div>
                <textarea
                  className="textarea"
                  id="description"
                  rows={5}
                  required
                  value={values.description}
                  onChange={(e) => set('description')(e.target.value)}
                  aria-describedby="e-desc"
                  placeholder="What did you expect, and what happened instead?"
                  {...invalid('description')}
                />
                {shown('description') && (
                  <p className="field-error" id="e-desc">
                    {shown('description')}
                  </p>
                )}
              </div>
              <SeverityGroup
                value={values.severity}
                onChange={set('severity')}
                error={shown('severity')}
              />
            </section>

            <section className="form-section" aria-labelledby="sec-opt">
              <div>
                <h2 id="sec-opt" className="section-title">
                  More detail <span className="badge">Optional</span>
                </h2>
                <span className="field-hint">
                  You can log the defect without these and add them later.
                </span>
              </div>
              <div className="field">
                <label htmlFor="steps">Steps to reproduce</label>
                <textarea
                  className="textarea"
                  id="steps"
                  rows={4}
                  value={values.steps}
                  onChange={(e) => set('steps')(e.target.value)}
                  placeholder={'1. Sign in\n2. Leave the checkout page open for 30 minutes\n3. Select Pay now'}
                />
              </div>
              <div className="field">
                <label htmlFor="env">Environment</label>
                <input
                  className="input"
                  id="env"
                  type="text"
                  autoComplete="off"
                  value={values.environment}
                  onChange={(e) => set('environment')(e.target.value)}
                  placeholder="Example: Safari 17 on macOS 14, staging build 2.8.1"
                />
              </div>
              <AttachmentPicker files={files} onChange={setFiles} error={shown('files')} />
            </section>

            <div className="form-actions cluster">
              {status === 'submitting' ? (
                <button type="button" className="btn btn-primary" disabled aria-disabled="true">
                  <span className="spinner" aria-hidden="true" /> Logging defect…
                </button>
              ) : (
                <button type="submit" className="btn btn-primary">
                  Log defect
                </button>
              )}
              <button type="button" className="btn btn-secondary" onClick={reset}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
