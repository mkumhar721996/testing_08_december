import type { Ref } from 'react'
import sprite from '../../design/icons.svg'

interface Props {
  value: string
  onChange: (value: string) => void
  onClear: () => void
  filtered: boolean
  inputRef: Ref<HTMLInputElement>
}

export default function MenuSearch({ value, onChange, onClear, filtered, inputRef }: Props) {
  return (
    <div className="search-row">
      <div className="field">
        <label htmlFor="menu-search">Search the menu</label>
        <div className="search-box">
          <svg className="icon" aria-hidden="true">
            <use href={`${sprite}#i-search`} />
          </svg>
          <input
            ref={inputRef}
            className="input"
            id="menu-search"
            type="search"
            autoComplete="off"
            placeholder="For example, pizza"
            aria-describedby="search-hint"
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
        </div>
      </div>
      {filtered && (
        <button type="button" className="btn btn-ghost" onClick={onClear}>
          Clear search and filter
        </button>
      )}
    </div>
  )
}
