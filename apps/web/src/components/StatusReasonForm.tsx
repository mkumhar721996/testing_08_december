import { useState, type FormEvent } from 'react'
import { changeDefectStatus } from '../api/history'

const VERBS: Record<string, string> = { Rejected: 'reject', Reopened: 'reopen' }

export default function StatusReasonForm({
  defectId,
  targetStatus,
  onChange,
}: {
  defectId: number
  targetStatus: string
  onChange: () => void
}) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const verb = VERBS[targetStatus]

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (verb && reason.trim() === '') {
      setError(`Enter a reason to ${verb} this defect.`)
      return
    }
    setError(null)
    try {
      await changeDefectStatus(defectId, targetStatus, verb ? reason.trim() : undefined)
      onChange()
    } catch {
      setError('The status could not be changed.')
    }
  }

  return (
    <form onSubmit={submit} noValidate className="stack">
      {verb && (
        <>
          <label htmlFor="status-reason">Reason</label>
          <textarea
            id="status-reason"
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </>
      )}
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <button type="submit">
        {verb ? `${verb[0].toUpperCase()}${verb.slice(1)} defect` : `Set status to ${targetStatus}`}
      </button>
    </form>
  )
}
