import { listDefects, listProjects } from '../api/defects'
import DefectTable from '../components/DefectTable'
import Icon from '../components/Icon'
import Pager from '../components/Pager'
import ProjectSwitcher from '../components/ProjectSwitcher'
import { listHash, navigate, useRoute } from '../router'
import { useLoad } from '../useLoad'

function Header({ hint, children }: { hint?: string; children?: React.ReactNode }) {
  return (
    <div className="page-header">
      <div className="page-title">
        <h1 className="h1">Defects</h1>
        {hint && <span className="field-hint">{hint}</span>}
      </div>
      {children && <div className="cluster">{children}</div>}
    </div>
  )
}

export default function DefectListPage() {
  const route = useRoute()
  const projectId = route.name === 'defects' ? route.projectId : 0
  const pageNo = route.name === 'defects' ? route.page : 1
  const projects = useLoad(listProjects, 'projects')
  const defects = useLoad(() => listDefects(projectId, pageNo), `${projectId}/${pageNo}`)
  const myProjects = projects.load.status === 'ready' ? projects.load.data : []
  const projectName = myProjects.find((p) => p.id === projectId)?.name ?? 'this project'

  if (defects.load.status === 'forbidden') {
    const first = myProjects[0]
    return (
      <div className="page">
        <Header />
        <div className="page-body">
          <div className="empty-state">
            <Icon name="users" large />
            <h2 className="h2">You're not a member of this project</h2>
            <p className="none">
              Only project members can see its defects. Ask a Manager to add you, or open one of your projects.
            </p>
            {first && (
              <button type="button" className="btn btn-secondary" onClick={() => navigate(listHash(first.id))}>
                Go to {first.name}
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  if (defects.load.status === 'error') {
    return (
      <div className="page">
        <Header />
        <div className="page-body stack">
          <div className="alert alert-danger" role="alert">
            <Icon name="flag" />
            <div>
              <strong>The defects couldn't be loaded.</strong> The service didn't respond, and nothing was changed.
              Try again in a moment.
            </div>
          </div>
          <div>
            <button type="button" className="btn btn-secondary" onClick={defects.retry}>
              Try again
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (defects.load.status === 'loading' || projects.load.status === 'loading') {
    return (
      <div className="page">
        <div role="status" aria-busy="true" aria-label="Loading defects" className="stack">
          <Header hint="Loading the defects…" />
          <div className="page-body stack" style={{ gap: 'var(--space-1)' }}>
            {Array.from({ length: 6 }, (_, i) => (
              <span key={i} className="skeleton skel-row" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  const { items, page, page_size, total } = defects.load.data
  const switcher = (
    <ProjectSwitcher projects={myProjects} currentId={projectId} onSelect={(id) => navigate(listHash(id))} />
  )

  if (total === 0) {
    return (
      <div className="page">
        <Header hint={`0 defects in ${projectName}.`}>{switcher}</Header>
        <div className="page-body">
          <div className="empty-state">
            <Icon name="flag" large />
            <h2 className="h2">No defects yet in {projectName}</h2>
            <p className="none">Defects logged by anyone on the project appear here, newest first.</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <Header hint={`${total} ${total === 1 ? 'defect' : 'defects'} in ${projectName}, newest first.`}>
        {switcher}
      </Header>
      <div className="page-body">
        <DefectTable defects={items} />
        <Pager page={page} pageSize={page_size} total={total} onPage={(n) => navigate(listHash(projectId, n))} />
      </div>
    </div>
  )
}
