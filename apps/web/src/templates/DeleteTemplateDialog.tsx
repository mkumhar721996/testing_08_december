import { useEffect, useRef, useState } from 'react'
import { deleteTemplate } from './api'
import { plural } from './formatDue'

type Props = {
  id: number
  name: string
  taskCount: number
  onCancel: () => void
  onDeleted: () => void
}

export default function DeleteTemplateDialog({ id, name, taskCount, onCancel, onDeleted }: Props) {
  const cancelRef = useRef<HTMLButtonElement>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    cancelRef.current?.focus()
  }, [])

  const confirm = async () => {
    setBusy(true)
    setFailed(false)
    try {
      await deleteTemplate(id)
      onDeleted()
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  return (
    <>
      <div className="backdrop" onClick={onCancel} />
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="del-title"
        onKeyDown={(e) => e.key === 'Escape' && onCancel()}
      >
        <div className="stack">
          <h2 id="del-title" className="modal-title">
            Delete “{name}”?
          </h2>
          <p className="text-muted">
            The template and its {plural(taskCount, 'task')} are removed from the list. Tasks
            already assigned to hires stay on their checklists unchanged.
          </p>
          {failed && (
            <div className="alert alert-danger" role="alert">
              The template could not be deleted. Try again in a moment.
            </div>
          )}
          <div className="cluster modal-actions">
            <button ref={cancelRef} className="btn btn-secondary" type="button" onClick={onCancel}>
              Cancel
            </button>
            <button className="btn btn-danger" type="button" onClick={confirm} disabled={busy}>
              Delete template
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
