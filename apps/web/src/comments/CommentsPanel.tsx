import { useCallback, useEffect, useId, useState } from 'react'
import { addComment, ApiError, listComments, type Comment } from './api'

type Props = { defectId: string }

export function CommentsPanel({ defectId }: Props) {
  const [comments, setComments] = useState<Comment[] | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [draft, setDraft] = useState('')
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const fieldId = useId()

  const load = useCallback(async () => {
    setLoadFailed(false)
    try {
      setComments(await listComments(defectId))
    } catch {
      setLoadFailed(true)
    }
  }, [defectId])

  useEffect(() => {
    setComments(null)
    void load()
  }, [load])

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!draft.trim()) {
      setSubmitError('Write a comment before adding it.')
      return
    }
    setSubmitting(true)
    setSubmitError(null)
    try {
      await addComment(defectId, draft)
      setDraft('')
      await load()
    } catch (err) {
      setSubmitError(
        err instanceof ApiError && err.status === 404
          ? 'You no longer have access to this defect.'
          : 'The comment could not be added. Try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="card stack" aria-labelledby={`${fieldId}-title`}>
      <div className="card-header">
        <h2 id={`${fieldId}-title`}>Comments</h2>
      </div>

      {loadFailed ? (
        <div className="empty-state" role="alert">
          <p>Comments could not be loaded.</p>
          <button type="button" className="btn btn-secondary" onClick={() => void load()}>
            Try again
          </button>
        </div>
      ) : comments === null ? (
        <div className="stack" aria-busy="true">
          <div className="skeleton" style={{ height: 'var(--space-6)' }} />
          <div className="skeleton" style={{ height: 'var(--space-6)' }} />
        </div>
      ) : comments.length === 0 ? (
        <div className="empty-state">
          <p>No comments yet. Add the first comment to this defect.</p>
        </div>
      ) : (
        <ul className="stack" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {comments.map((c) => (
            <li key={c.id}>
              <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-fg-muted)' }}>
                <strong style={{ color: 'var(--color-fg)', fontWeight: 'var(--font-weight-medium)' }}>
                  {c.author_name}
                </strong>{' '}
                <time dateTime={c.created_at} title={new Date(c.created_at).toLocaleString()}>
                  {new Date(c.created_at).toLocaleString()}
                </time>
              </div>
              <p style={{ whiteSpace: 'pre-wrap' }}>{c.body}</p>
            </li>
          ))}
        </ul>
      )}

      <form className="stack" onSubmit={(e) => void submit(e)} noValidate>
        <div className="field">
          <label htmlFor={fieldId}>Comment</label>
          <textarea
            id={fieldId}
            className="textarea"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            aria-invalid={submitError ? true : undefined}
            aria-describedby={submitError ? `${fieldId}-error` : undefined}
          />
          {submitError && (
            <p id={`${fieldId}-error`} className="field-error">
              {submitError}
            </p>
          )}
        </div>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          Add comment
        </button>
      </form>
    </section>
  )
}
