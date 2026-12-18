import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'

type Props = {
  busy: boolean
  error: string | null
  onSubmit: (title: string) => void
  onCancel: () => void
}

const FOCUSABLE = 'input, button:not(:disabled)'

export default function AssignTaskModal({ busy, error, onSubmit, onCancel }: Props) {
  const [title, setTitle] = useState('')
  const [missing, setMissing] = useState(false)
  const dialog = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)

  // Focus moves into the dialog on open and back to the opener on close.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    input.current?.focus()
    return () => opener?.focus()
  }, [])

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!title.trim()) {
      setMissing(true)
      input.current?.focus()
      return
    }
    onSubmit(title.trim())
  }

  function keyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') return onCancel()
    if (event.key !== 'Tab') return
    const items = Array.from(dialog.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])
    const first = items[0]
    const last = items[items.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return (
    <>
      <div className="backdrop" onClick={onCancel} />
      <div ref={dialog} className="modal" role="dialog" aria-modal="true" aria-labelledby="as-title" onKeyDown={keyDown}>
        <form className="stack" noValidate onSubmit={submit}>
          <h2 id="as-title" className="section-title">
            Assign a task
          </h2>
          {error && (
            <div className="alert alert-danger" role="alert">
              <span>{error}</span>
            </div>
          )}
          <div className="field">
            <label htmlFor="as-task">Task</label>
            <input
              ref={input}
              className={`input${missing ? ' is-invalid' : ''}`}
              id="as-task"
              type="text"
              autoComplete="off"
              value={title}
              aria-invalid={missing ? true : undefined}
              aria-describedby={missing ? 'as-task-err' : undefined}
              onChange={(e) => setTitle(e.target.value)}
            />
            {missing && (
              <div className="field-error" id="as-task-err">
                Enter the task to assign.
              </div>
            )}
          </div>
          <div className="cluster" style={{ justifyContent: 'flex-end' }}>
            <button className="btn btn-secondary" type="button" onClick={onCancel}>
              Cancel
            </button>
            <button className="btn btn-primary" type="submit" disabled={busy}>
              Assign task
            </button>
          </div>
        </form>
      </div>
    </>
  )
}
