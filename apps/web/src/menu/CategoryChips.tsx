import type { Category } from './types'

interface Props {
  categories: Category[]
  selected: string | null
  onSelect: (id: string | null) => void
}

export default function CategoryChips({ categories, selected, onSelect }: Props) {
  const chips: { id: string | null; name: string }[] = [{ id: null, name: 'All' }, ...categories]
  return (
    <div className="chip-row" role="group" aria-label="Filter by category">
      {chips.map((c) => (
        <button
          key={c.id ?? 'all'}
          type="button"
          className="chip"
          aria-pressed={selected === c.id}
          onClick={() => onSelect(c.id)}
        >
          {c.name}
        </button>
      ))}
    </div>
  )
}
