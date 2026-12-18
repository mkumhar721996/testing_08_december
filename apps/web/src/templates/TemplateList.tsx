import { useCallback, useEffect, useState } from 'react'
import Icon from '../components/Icon'
import DeleteTemplateDialog from './DeleteTemplateDialog'
import { listTemplates, type TemplateSummary } from './api'
import { formatRange, formatUpdated, plural } from './formatDue'

type Props = {
  onOpen: (id: number) => void
  onCreate: () => void
  onEdit: (id: number) => void
  notify: (message: string) => void
}

type State = 'loading' | 'error' | 'ready'

export default function TemplateList({ onOpen, onCreate, onEdit, notify }: Props) {
  const [state, setState] = useState<State>('loading')
  const [templates, setTemplates] = useState<TemplateSummary[]>([])
  const [deleting, setDeleting] = useState<TemplateSummary | null>(null)

  const load = useCallback(() => {
    setState('loading')
    listTemplates().then(
      (items) => {
        setTemplates(items)
        setState('ready')
      },
      () => setState('error'),
    )
  }, [])

  useEffect(load, [load])

  const createButton = (
    <button className="btn btn-primary" type="button" onClick={onCreate}>
      <Icon name="plus" />
      Create template
    </button>
  )

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-title">
          <h1>Onboarding templates</h1>
          <span className="text-muted">Reusable checklists. Each hire starts from one of these.</span>
        </div>
        <div className="page-actions">{createButton}</div>
      </div>

      <div className="page-body">
        {state === 'loading' && (
          <div className="stack stack-sm" aria-busy="true">
            <span className="text-muted" role="status">
              Loading templates…
            </span>
            <span className="skeleton" />
            <span className="skeleton" />
            <span className="skeleton" />
          </div>
        )}

        {state === 'error' && (
          <div className="alert alert-danger" role="alert">
            <div className="stack stack-sm">
              <strong>Templates could not be loaded</strong>
              <span>
                The list did not come back from the server. Your templates are safe. Try again in a
                moment.
              </span>
              <div>
                <button className="btn btn-secondary btn-sm" type="button" onClick={load}>
                  Try again
                </button>
              </div>
            </div>
          </div>
        )}

        {state === 'ready' && templates.length === 0 && (
          <div className="card">
            <div className="empty-state">
              <svg className="icon icon-lg" aria-hidden="true">
                <use href="/icons.svg#i-check" />
              </svg>
              <h3>No onboarding templates yet</h3>
              <p>
                A template is a checklist of tasks, each due a number of days after the start date.
                Create one and every hire can start from the same list.
              </p>
              {createButton}
            </div>
          </div>
        )}

        {state === 'ready' && templates.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <caption className="text-muted list-count" aria-live="polite">
                {plural(templates.length, 'template')}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Template</th>
                  <th scope="col" className="num">
                    Tasks
                  </th>
                  <th scope="col">Due dates</th>
                  <th scope="col">Updated</th>
                  <th scope="col" aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {templates.map((t) => (
                  <tr key={t.id}>
                    <td className="wrap">
                      <button className="link-btn" type="button" onClick={() => onOpen(t.id)}>
                        {t.name}
                      </button>
                    </td>
                    <td className="num">{t.taskCount}</td>
                    <td>{formatRange(t.minDays, t.maxDays)}</td>
                    <td>{formatUpdated(t.updatedAt)}</td>
                    <td>
                      <div className="cell-actions">
                        <button
                          className="btn btn-ghost btn-sm"
                          type="button"
                          onClick={() => onEdit(t.id)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-ghost btn-sm"
                          type="button"
                          aria-label={`Delete ${t.name}`}
                          onClick={() => setDeleting(t)}
                        >
                          <Icon name="trash" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {deleting && (
        <DeleteTemplateDialog
          id={deleting.id}
          name={deleting.name}
          taskCount={deleting.taskCount}
          onCancel={() => setDeleting(null)}
          onDeleted={() => {
            setTemplates((items) => items.filter((t) => t.id !== deleting.id))
            setDeleting(null)
            notify('Template deleted. Assigned tasks are unchanged.')
          }}
        />
      )}
    </div>
  )
}
