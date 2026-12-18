const SEVERITIES = [
  { id: 'critical', value: 'Critical', hint: 'Blocks work or loses data. No workaround.' },
  { id: 'high', value: 'High', hint: 'A main feature fails. A workaround is hard.' },
  { id: 'medium', value: 'Medium', hint: 'Something fails, and there is a workaround.' },
  { id: 'low', value: 'Low', hint: 'Cosmetic or minor, with little effect.' },
]

type Props = { value: string; onChange: (value: string) => void; error?: string }

export default function SeverityGroup({ value, onChange, error }: Props) {
  return (
    <fieldset className="field" aria-describedby={error ? 'sev-hint e-sev' : 'sev-hint'}>
      <legend className="field-label">
        Severity <span className="req" aria-hidden="true">*</span>
      </legend>
      <div className="grid grid-2">
        {SEVERITIES.map((s) => (
          <label key={s.id} className="sev-option">
            <input
              className="radio"
              type="radio"
              name="severity"
              value={s.value}
              checked={value === s.value}
              onChange={() => onChange(s.value)}
            />
            <span className="sev-text">
              <span className="sev-name">{s.value}</span>
              <span className="sev-hint">{s.hint}</span>
            </span>
          </label>
        ))}
      </div>
      <span className="field-hint" id="sev-hint">
        You set severity. A Manager sets priority after the defect is logged.
      </span>
      {error && (
        <p className="field-error" id="e-sev">
          {error}
        </p>
      )}
    </fieldset>
  )
}
