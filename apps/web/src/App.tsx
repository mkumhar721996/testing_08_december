import { useEffect } from 'react'
import { listProjects } from './api/defects'
import AppShell from './components/AppShell'
import Icon from './components/Icon'
import DefectDetailPage from './pages/DefectDetailPage'
import DefectListPage from './pages/DefectListPage'
import { listHash, navigate, useRoute } from './router'
import { useLoad } from './useLoad'

/** `#/` opens the list of the user's first project. */
function Home() {
  const { load, retry } = useLoad(listProjects, 'projects')
  const first = load.status === 'ready' ? load.data[0] : undefined

  useEffect(() => {
    if (first) navigate(listHash(first.id))
  }, [first])

  if (load.status === 'error' || load.status === 'forbidden') {
    return (
      <div className="page">
        <div className="alert alert-danger" role="alert">
          <Icon name="flag" />
          <div>
            <strong>Your projects couldn't be loaded.</strong> Try again in a moment.
          </div>
        </div>
        <div>
          <button type="button" className="btn btn-secondary" onClick={retry}>
            Try again
          </button>
        </div>
      </div>
    )
  }
  if (load.status === 'ready' && !first) {
    return (
      <div className="page">
        <div className="empty-state">
          <Icon name="users" large />
          <h1 className="h1">You're not in any project yet</h1>
          <p className="none">Ask a Manager to add you to a project to see its defects.</p>
        </div>
      </div>
    )
  }
  return (
    <div className="page" role="status" aria-busy="true" aria-label="Loading projects">
      <span className="skeleton skel-row" />
    </div>
  )
}

export default function App() {
  const route = useRoute()
  return (
    <AppShell>
      {route.name === 'defects' && <DefectListPage />}
      {route.name === 'defect' && <DefectDetailPage />}
      {route.name === 'home' && <Home />}
    </AppShell>
  )
}
