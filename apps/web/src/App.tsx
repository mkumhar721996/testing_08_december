import { useEffect, useState } from 'react'
import TemplateDetail from './templates/TemplateDetail'
import TemplateEditor from './templates/TemplateEditor'
import TemplateList from './templates/TemplateList'

type View =
  | { name: 'list' }
  | { name: 'detail'; id: number }
  | { name: 'editor'; id?: number }

export default function App() {
  const [view, setView] = useState<View>({ name: 'list' })
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(timer)
  }, [toast])

  const toList = () => setView({ name: 'list' })

  return (
    <>
      <main className="app-content">
        {view.name === 'list' && (
          <TemplateList
            onOpen={(id) => setView({ name: 'detail', id })}
            onCreate={() => setView({ name: 'editor' })}
            onEdit={(id) => setView({ name: 'editor', id })}
            notify={setToast}
          />
        )}
        {view.name === 'detail' && (
          <TemplateDetail
            id={view.id}
            onBack={toList}
            onEdit={() => setView({ name: 'editor', id: view.id })}
            onDeleted={() => {
              toList()
              setToast('Template deleted. Assigned tasks are unchanged.')
            }}
          />
        )}
        {view.name === 'editor' && (
          <TemplateEditor
            key={view.id ?? 'new'}
            id={view.id}
            onSaved={(id) => {
              setView({ name: 'detail', id })
              setToast('Template saved')
            }}
            onCancel={() => (view.id === undefined ? toList() : setView({ name: 'detail', id: view.id }))}
          />
        )}
      </main>
      {toast && (
        <div className="toast" role="status">
          <span>{toast}</span>
        </div>
      )}
    </>
  )
}
