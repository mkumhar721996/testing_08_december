import { useCallback, useEffect, useState } from 'react'
import { fetchDefectHistory, HistoryAccessError, type HistoryEntry } from '../api/history'

type State =
  | { name: 'loading' }
  | { name: 'ready'; entries: HistoryEntry[] }
  | { name: 'error' }
  | { name: 'denied' }

const messageStyle = { color: 'var(--color-danger-text)', fontSize: 'var(--font-size-sm)' }

function Change({ entry }: { entry: HistoryEntry }) {
  if (entry.kind === 'status') {
    return (
      <>
        Status {entry.old_value ?? '—'} → <span className="badge">{entry.new_value}</span>
      </>
    )
  }
  return (
    <>
      {entry.field}: {entry.old_value ?? '—'} → {entry.new_value ?? '—'}
    </>
  )
}

export default function DefectHistory({ defectId }: { defectId: number }) {
  const [state, setState] = useState<State>({ name: 'loading' })

  const load = useCallback(() => {
    setState({ name: 'loading' })
    fetchDefectHistory(defectId).then(
      (entries) => setState({ name: 'ready', entries }),
      (err) => setState(err instanceof HistoryAccessError ? { name: 'denied' } : { name: 'error' }),
    )
  }, [defectId])

  useEffect(load, [load])

  return (
    <section aria-labelledby="defect-history-heading">
      <h2
        id="defect-history-heading"
        style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}
      >
        <svg
          aria-hidden="true"
          style={{ width: 'var(--icon-size-sm)', height: 'var(--icon-size-sm)' }}
        >
          <use href="/design/icons.svg#i-clock" />
        </svg>
        History
      </h2>
      {state.name === 'loading' && (
        <div aria-busy="true" aria-label="Loading history">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="skeleton"
              style={{ height: 'var(--density-row-height)', marginBottom: 'var(--space-2)' }}
            />
          ))}
        </div>
      )}
      {state.name === 'denied' && (
        <p style={messageStyle}>You do not have access to this defect's history.</p>
      )}
      {state.name === 'error' && (
        <div role="alert">
          <p style={messageStyle}>The history could not be loaded.</p>
          <button type="button" onClick={load}>
            Try again
          </button>
        </div>
      )}
      {state.name === 'ready' && state.entries.length === 0 && (
        <div className="empty-state">
          <p>No changes recorded yet.</p>
        </div>
      )}
      {state.name === 'ready' && state.entries.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>When</th>
                <th>Who</th>
                <th>Change</th>
                <th>Reason</th>
              </tr>
            </thead>
            <tbody>
              {state.entries.map((e) => (
                <tr key={e.id}>
                  <td>
                    <time dateTime={e.created_at}>{new Date(e.created_at).toLocaleString()}</time>
                  </td>
                  <td>{e.actor.name}</td>
                  <td>
                    <Change entry={e} />
                  </td>
                  <td style={{ color: 'var(--color-fg-muted)' }}>{e.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
