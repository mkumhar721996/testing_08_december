import { useRef } from 'react'
import CategoryChips from './CategoryChips'
import MenuSearch from './MenuSearch'
import MenuSection from './MenuSection'
import { useMenu } from './useMenu'
import type { MenuResponse } from './types'
import './menu.css'

function LoadingState() {
  const card = (
    <div className="card card-flush">
      <div className="skeleton sk-photo" />
      <div className="stack stack-sm menu-skeleton-body">
        <div className="skeleton sk-line sk-line-long" />
        <div className="skeleton sk-line" />
        <div className="skeleton sk-line sk-line-short" />
      </div>
    </div>
  )
  return (
    <div className="page-body" role="group" aria-busy="true" aria-label="Loading the menu">
      <div className="skeleton sk-toolbar" />
      <div className="category">
        <div className="skeleton sk-heading" />
        <div className="menu-grid">
          {card}
          {card}
          {card}
        </div>
      </div>
    </div>
  )
}

function countText(data: MenuResponse, shown: number, filtered: boolean) {
  if (shown === 0) return 'No items found'
  if (!filtered) return `Showing all ${data.total_count} items`
  return `Showing ${shown} ${shown === 1 ? 'item' : 'items'} of ${data.total_count}`
}

export default function MenuPage() {
  const { filter, appliedQ, setQuery, setCategory, clear, status, data, retry } = useMenu()
  const searchRef = useRef<HTMLInputElement>(null)

  // Text and count describe the data on screen, which follows the debounced query.
  const query = appliedQ.trim()
  const filtered = query !== '' || filter.category !== null

  const clearAndFocus = () => {
    clear()
    searchRef.current?.focus()
  }

  let body
  if (status === 'error') {
    body = (
      <div className="page-body">
        <div className="alert alert-danger" role="alert">
          <strong>The menu did not load.</strong> Search and categories are unavailable until it
          does. Check your connection and try again.
        </div>
        <div>
          <button type="button" className="btn btn-primary" onClick={retry}>
            Try again
          </button>
        </div>
      </div>
    )
  } else if (status === 'loading' || !data) {
    body = <LoadingState />
  } else if (data.total_count === 0) {
    body = (
      <div className="page-body">
        <div className="empty-state card">
          <h3>The menu is being updated</h3>
          <p>
            No dishes are listed right now, so there is nothing to search. Please check back soon.
          </p>
          <button type="button" className="btn btn-secondary" onClick={retry}>
            Check again
          </button>
        </div>
      </div>
    )
  } else {
    const shown = data.sections.reduce((n, s) => n + s.items.length, 0)
    const categoryName = data.categories.find((c) => c.id === filter.category)?.name
    const title = query
      ? `No items found for “${query}”${categoryName ? ` in ${categoryName}` : ''}`
      : `No items found${categoryName ? ` in ${categoryName}` : ''}`
    body = (
      <div className="page-body">
        <form className="menu-filter" role="search" aria-label="Search the menu" onSubmit={(e) => e.preventDefault()}>
          <MenuSearch
            value={filter.q}
            onChange={setQuery}
            onClear={clearAndFocus}
            filtered={filtered}
            inputRef={searchRef}
          />
          <p className="field-hint" id="search-hint">
            Matches part of a dish name, in any case. Try “pizza”, “gherita” or “sushi”.
          </p>
          <CategoryChips
            categories={data.categories}
            selected={filter.category}
            onSelect={setCategory}
          />
        </form>
        <p className="result-count" role="status" aria-live="polite">
          {countText(data, shown, filtered)}
        </p>
        <div className="stack stack-lg">
          {data.sections.map((section) => (
            <MenuSection key={section.category.id} section={section} />
          ))}
        </div>
        {shown === 0 && (
          <div className="empty-state card">
            <h3>{title}</h3>
            <p>Check the spelling, try a shorter word or choose another category.</p>
            <button type="button" className="btn btn-secondary" onClick={clearAndFocus}>
              Clear search and filter
            </button>
          </div>
        )}
      </div>
    )
  }

  return (
    <main className="site-main">
      <div className="page">
        <div className="page-header">
          <div className="page-title">
            <h1 className="menu-title">Menu</h1>
            <p className="lead">Search by dish name or choose a category.</p>
          </div>
        </div>
        {body}
      </div>
    </main>
  )
}
