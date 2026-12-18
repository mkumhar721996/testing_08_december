import { useState } from 'react'
import Icon from '../../components/Icon'
import { MAX_FILES, checkFile, formatSize } from './validation'

type Rejection = { name: string; reason: string }
type Props = { files: File[]; onChange: (files: File[]) => void; error?: string }

export default function AttachmentPicker({ files, onChange, error }: Props) {
  const [rejections, setRejections] = useState<Rejection[]>([])

  function add(picked: File[]) {
    const kept = [...files]
    const rejected: Rejection[] = []
    for (const file of picked) {
      const reason = checkFile(file, kept.length)
      if (reason) rejected.push({ name: file.name, reason })
      else kept.push(file)
    }
    setRejections(rejected)
    onChange(kept)
  }

  return (
    <div className="field">
      <span className="field-label" id="att-l">
        Attachments
      </span>
      <div className="drop">
        <span className="field-hint" id="att-hint">
          PNG, JPG, PDF, plain-text or log files. Up to 10 MB each, and up to {MAX_FILES} files.
        </span>
        <input
          type="file"
          multiple
          aria-labelledby="att-l"
          aria-describedby="att-hint"
          onChange={(e) => {
            add(Array.from(e.target.files ?? []))
            e.target.value = ''
          }}
        />
      </div>
      <div className="stack tight">
        <p className="field-hint" aria-live="polite">
          {files.length ? `${files.length} of ${MAX_FILES} files attached.` : 'No files attached.'}
        </p>
        {error && <p className="field-error">{error}</p>}
        {rejections.map((r, i) => (
          <div key={`${r.name}-${i}`} className="alert alert-danger" role="alert">
            <Icon name="flag" />
            <div>
              <strong>{r.name} wasn't attached.</strong> {r.reason}
            </div>
          </div>
        ))}
        {files.map((f, i) => (
          <div key={`${f.name}-${i}`} className="attach-row">
            <span className="attach-name">{f.name}</span>
            <span className="attach-size">{formatSize(f.size)}</span>
            <button
              type="button"
              className="btn btn-ghost btn-icon btn-sm"
              aria-label={`Remove ${f.name}`}
              onClick={() => {
                setRejections([])
                onChange(files.filter((_, j) => j !== i))
              }}
            >
              <Icon name="trash" />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
