import Icon from '../../components/Icon'
import type { LoggedDefect } from '../../api/defects'

const SEVERITY_BADGE: Record<string, string> = {
  Critical: 'badge-danger',
  High: 'badge-warning',
  Medium: 'badge-info',
  Low: '',
}

type Props = { defect: LoggedDefect; onLogAnother: () => void }

export default function LoggedConfirmation({ defect, onLogAnother }: Props) {
  const count = defect.attachment_count
  return (
    <div className="stack">
      <div className="alert alert-success" role="status">
        <Icon name="check" />
        <div>
          <strong>Defect logged.</strong> It is now in {defect.project.name}.
        </div>
      </div>
      <section className="card" aria-labelledby="logged-h">
        <div className="card-header">
          <h2 id="logged-h" className="section-title">
            {defect.title}
          </h2>
          <span className={`badge ${SEVERITY_BADGE[defect.severity] ?? ''}`}>{defect.severity}</span>
        </div>
        <dl className="record">
          <dt>Project</dt>
          <dd>{defect.project.name}</dd>
          <dt>Reporter</dt>
          <dd>{defect.reporter.display_name} (you)</dd>
          <dt>Severity</dt>
          <dd>{defect.severity}</dd>
          <dt>Priority</dt>
          <dd>
            <span className="badge">{defect.priority ?? 'Not set'}</span>{' '}
            {!defect.priority && <span className="field-hint">A Manager sets priority.</span>}
          </dd>
          <dt>Attachments</dt>
          <dd>{count === 0 ? 'None' : `${count} ${count === 1 ? 'file' : 'files'}`}</dd>
        </dl>
      </section>
      <div className="cluster">
        <button type="button" className="btn btn-primary" onClick={onLogAnother}>
          Log another defect
        </button>
        {/* The destination arrives with View defect list and detail. */}
        <button type="button" className="btn btn-secondary">
          View defect
        </button>
      </div>
    </div>
  )
}
