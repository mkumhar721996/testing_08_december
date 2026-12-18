type PagerProps = {
  page: number
  pageSize: number
  total: number
  onPage: (page: number) => void
}

export default function Pager({ page, pageSize, total, onPage }: PagerProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1
  const last = Math.min(page * pageSize, total)
  const atStart = page <= 1
  const atEnd = page >= totalPages
  return (
    <nav className="pager" aria-label="Defect list pages">
      <span className="field-hint" aria-live="polite">
        {`Showing ${first}–${last} of ${total} defects. Page ${page} of ${totalPages}.`}
      </span>
      <div className="pager-btns">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={atStart}
          aria-disabled={atStart}
          onClick={() => onPage(page - 1)}
        >
          Previous
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={atEnd}
          aria-disabled={atEnd}
          onClick={() => onPage(page + 1)}
        >
          Next
        </button>
      </div>
    </nav>
  )
}
