import { useEffect, useState } from 'react'
import Icon from '../components/Icon'
import DeleteTemplateDialog from './DeleteTemplateDialog'
import { getTemplate, type Template } from './api'
import { formatDue, formatUpdated, plural } from './formatDue'

type Props = {
  id: number
  onBack: () => void
  onEdit: () => void
  onDeleted: () => void
}

export default function TemplateDetail({ id, onBack, onEdit, onDeleted }: Props) {
  const [template, setTemplate] = useState<Template | null>(null)
  const [failed, setFailed] = useState(false)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    setTemplate(null)
    setFailed(false)
    getTemplate(id).then(setTemplate, () => setFailed(true))
  }, [id])

  const crumbs = (current: string) => (
    <nav aria-label="Breadcrumb">
      <ol className="breadcrumb">
        <li>
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault()
              onBack()
            }}
          >
            Onboarding templates
          </a>
        </li>
        <li aria-current="page">{current}</li>
      </ol>
    </nav>
  )

  if (failed || !template) {
    return (
      <div className="page">
        {crumbs('Template')}
        <div className="page-body">
          {failed ? (
            <div className="alert alert-danger" role="alert">
              <strong>Template could not be loaded</strong>
            </div>
          ) : (
            <div className="stack stack-sm" aria-busy="true">
              <span className="text-muted" role="status">
                Loading template…
              </span>
              <span className="skeleton" />
              <span className="skeleton" />
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      {crumbs(template.name)}
      <div className="page-header">
        <div className="page-title">
          <h1 className="wrap">{template.name}</h1>
          <span className="text-muted">
            {plural(template.tasks.length, 'task')}, updated {formatUpdated(template.updatedAt)}
          </span>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary" type="button" onClick={onEdit}>
            <Icon name="tag" />
            Edit tasks
          </button>
          <button className="btn btn-secondary" type="button" onClick={() => setConfirming(true)}>
            <Icon name="trash" />
            Delete template
          </button>
        </div>
      </div>
      <div className="page-body">
        <div className="alert alert-info">
          <Icon name="user" />
          <span>
            Editing or deleting this template does not change tasks already assigned to hires.
          </span>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Task</th>
                <th scope="col">Due date</th>
              </tr>
            </thead>
            <tbody>
              {template.tasks.map((task, i) => (
                <tr key={i}>
                  <td className="wrap">{task.title}</td>
                  <td>
                    <span className="badge badge-primary">{formatDue(task.daysAfterStart)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {confirming && (
        <DeleteTemplateDialog
          id={template.id}
          name={template.name}
          taskCount={template.tasks.length}
          onCancel={() => setConfirming(false)}
          onDeleted={onDeleted}
        />
      )}
    </div>
  )
}
