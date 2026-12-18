import { useCallback, useEffect, useState } from 'react'
import AppShell from './components/AppShell'
import HireRecord from './components/HireRecord'
import RegisterHireForm from './components/RegisterHireForm'
import Toast from './components/Toast'

type Route = { name: 'register' } | { name: 'record'; id: number }

function parseRoute(hash: string): Route {
  const match = /^#\/new-hires\/(\d+)$/.exec(hash)
  return match ? { name: 'record', id: Number(match[1]) } : { name: 'register' }
}

export default function App() {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash))
  const [toast, setToast] = useState<string | null>(null)
  const dismiss = useCallback(() => setToast(null), [])

  useEffect(() => {
    const onHashChange = () => setRoute(parseRoute(window.location.hash))
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  return (
    <AppShell>
      {route.name === 'record' ? (
        <HireRecord key={route.id} employeeId={route.id} onToast={setToast} />
      ) : (
        <RegisterHireForm onToast={setToast} />
      )}
      {toast && <Toast message={toast} onDismiss={dismiss} />}
    </AppShell>
  )
}
