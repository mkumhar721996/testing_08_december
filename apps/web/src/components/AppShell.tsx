import { useState, type ReactNode } from 'react'
import sprite from '../../design/icons.svg?raw'

const NAV = [
  { id: 'overview', label: 'Overview', icon: 'home' },
  { id: 'boards', label: 'Boards', icon: 'kanban' },
  { id: 'my-tasks', label: 'My tasks', icon: 'check' },
  { id: 'settings', label: 'Settings', icon: 'sliders' },
] as const

// The sprite file starts with an XML prolog and a comment; only the <svg> belongs in the page.
const SPRITE = sprite.slice(sprite.indexOf('<svg'))

export function Icon({ name }: { name: string }) {
  return (
    <svg className="icon" aria-hidden="true">
      <use href={`#i-${name}`} />
    </svg>
  )
}

export default function AppShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="app-shell" data-shell="sidebar">
      <div style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }} dangerouslySetInnerHTML={{ __html: SPRITE }} />
      <nav id="app-nav" className="app-nav" aria-label="Main" hidden={!menuOpen}>
        <a className="app-brand" href="#/new-hires/new">
          <span className="app-brand-mark" aria-hidden="true">P</span>
          <span>Product</span>
        </a>
        {NAV.map((item) => (
          <a
            key={item.id}
            className="app-nav-item"
            href="#/new-hires/new"
            aria-current={item.id === 'settings' ? 'page' : undefined}
          >
            <Icon name={item.icon} />
            <span>{item.label}</span>
          </a>
        ))}
      </nav>
      <div className="app-main">
        <header className="app-header">
          <button
            className="btn btn-ghost app-menu"
            type="button"
            aria-controls="app-nav"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            Menu
          </button>
          <div className="app-header-spacer" />
          <button className="btn btn-ghost btn-icon" type="button" aria-label="Search">
            <Icon name="search" />
          </button>
          <button className="btn btn-ghost btn-icon" type="button" aria-label="Alerts">
            <Icon name="bell" />
          </button>
        </header>
        <main className="app-content">{children}</main>
        <footer className="app-footer">Product · Help · Privacy</footer>
      </div>
    </div>
  )
}
