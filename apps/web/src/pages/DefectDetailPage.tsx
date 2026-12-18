import { getDefect, type DefectDetail } from '../api/defects'
import { SeverityBadge, StatusBadge } from '../components/DefectBadges'
import Icon from '../components/Icon'
import Person from '../components/Person'
import { fileSize, fullDate, parseTimestamp, relativeTime } from '../format'
import { listHash, navigate, useRoute } from '../router'
import { useLoad } from '../useLoad'

const lines = (text: string | null) =>
  (text ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section className="stack" aria-labelledby={id} style={{ gap: 'var(--space-1)' }}>
      <h2 className="h2" id={id}>
        {title}
      </h2>
      {children}
    </section>
  )
}

function Loaded({ defect, onBack }: { defect: DefectDetail; onBack: () => void }) {
  const logged = parseTimestamp(defect.created_at)
  const steps = lines(defect.steps_to_reproduce)
  const environment = defect.environment?.trim()
  return (
    <div className="page">
      <div className="page-header">
        <div className="page-title">
          <nav className="crumbs" aria-label="Breadcrumb">
            <a href={listHash(defect.project.id)}>Defects</a>
            <span aria-hidden="true">/</span>
            <span>{defect.project.name}</span>
          </nav>
          <h1 className="h1">{defect.title}</h1>
          <span className="field-hint">
            <span className="mono">{defect.key}</span> logged{' '}
            <time dateTime={logged.toISOString()} title={fullDate(logged)}>
              {relativeTime(logged).toLowerCase()}
            </time>
          </span>
        </div>
        <div className="cluster">
          <button type="button" className="btn btn-secondary" onClick={onBack}>
            Back to defects
          </button>
        </div>
      </div>
      <div className="page-body detail-grid">
        <div className="stack" style={{ gap: 'var(--section-gap)' }}>
          <Section id="h-desc" title="Description">
            <p className="prose">{defect.description}</p>
          </Section>
          <Section id="h-steps" title="Steps to reproduce">
            {steps.length > 0 ? (
              <ol className="steps">
                {steps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            ) : (
              <p className="none">Not provided. The reporter didn't add steps to reproduce.</p>
            )}
          </Section>
          <Section id="h-env" title="Environment">
            {environment ? (
              <p className="prose">{environment}</p>
            ) : (
              <p className="none">Not provided. The reporter didn't add an environment.</p>
            )}
          </Section>
          <Section id="h-att" title="Attachments">
            {defect.attachments.length > 0 ? (
              <div className="stack" style={{ gap: 'var(--space-1)' }}>
                {defect.attachments.map((file) => (
                  <div key={file.id} className="attach-row">
                    <span className="attach-name">{file.filename}</span>
                    <span className="attach-size">{fileSize(file.size_bytes)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="none">No attachments.</p>
            )}
          </Section>
        </div>
        <aside className="card" aria-labelledby="h-facts">
          <div className="card-header">
            <h2 className="h2" id="h-facts">
              Details
            </h2>
          </div>
          <dl className="record">
            <dt>Severity</dt>
            <dd>
              <SeverityBadge severity={defect.severity} />
            </dd>
            <dt>Priority</dt>
            <dd>
              {defect.priority ? (
                <span className="badge">{defect.priority}</span>
              ) : (
                <>
                  <span className="badge">Not set</span> <span className="field-hint">A Manager sets priority.</span>
                </>
              )}
            </dd>
            <dt>Status</dt>
            <dd>
              <StatusBadge status={defect.status} />
            </dd>
            <dt>Reporter</dt>
            <dd>
              <Person person={defect.reporter} />
            </dd>
            <dt>Assignee</dt>
            <dd>
              <Person person={defect.assignee} />
            </dd>
            <dt>Project</dt>
            <dd>{defect.project.name}</dd>
            <dt>Logged</dt>
            <dd>
              <time dateTime={logged.toISOString()}>{fullDate(logged)}</time>
            </dd>
          </dl>
        </aside>
      </div>
    </div>
  )
}

export default function DefectDetailPage() {
  const route = useRoute()
  const defectId = route.name === 'defect' ? route.defectId : 0
  const { load, retry } = useLoad(() => getDefect(defectId), String(defectId))

  if (load.status === 'ready') return <Loaded defect={load.data} onBack={() => navigate(listHash(load.data.project.id))} />

  if (load.status === 'forbidden') {
    return (
      <div className="page">
        <div className="page-header">
          <div className="page-title">
            <h1 className="h1">This defect isn't available</h1>
          </div>
        </div>
        <div className="page-body">
          <div className="empty-state">
            <Icon name="users" large />
            <h2 className="h2">Only project members can open it</h2>
            <p className="none">
              You're not a member of the project this defect belongs to, so its details aren't shown. Ask a Manager to
              add you, or go back to your projects.
            </p>
            <button type="button" className="btn btn-secondary" onClick={() => navigate('#/')}>
              Back to defects
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (load.status === 'error') {
    return (
      <div className="page">
        <div className="page-header">
          <div className="page-title">
            <h1 className="h1">Defect</h1>
          </div>
        </div>
        <div className="page-body stack">
          <div className="alert alert-danger" role="alert">
            <Icon name="flag" />
            <div>
              <strong>This defect couldn't be loaded.</strong> The service didn't respond. Try again, or go back to
              the list.
            </div>
          </div>
          <div className="cluster">
            <button type="button" className="btn btn-secondary" onClick={retry}>
              Try again
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => navigate('#/')}>
              Back to defects
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <div role="status" aria-busy="true" aria-label="Loading the defect" className="stack">
        <div className="page-header">
          <div className="page-title">
            <span className="skeleton" style={{ width: '12rem' }} />
            <span className="skeleton" style={{ minHeight: 'var(--space-4)', width: '60%' }} />
          </div>
        </div>
        <div className="page-body detail-grid">
          <div className="stack">
            <span className="skeleton" style={{ minHeight: 'calc(var(--control-height-md) * 4)' }} />
            <span className="skeleton" style={{ minHeight: 'calc(var(--control-height-md) * 3)' }} />
          </div>
          <span className="skeleton" style={{ minHeight: 'calc(var(--control-height-md) * 7)' }} />
        </div>
      </div>
    </div>
  )
}
