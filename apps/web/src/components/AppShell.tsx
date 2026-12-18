import { useState, type ReactNode } from 'react'
import sprite from '../../design/icons.svg?raw'
import Icon, { type IconName } from './Icon'

const NAV: { id: string; label: string; icon: IconName }[] = [
  { id: 'overview', label: 'Overview', icon: 'home' },
  { id: 'boards', label: 'Boards', icon: 'kanban' },
  { id: 'my-tasks', label: 'My tasks', icon: 'check' },
  { id: 'settings', label: 'Settings', icon: 'sliders' },
]

// Defects sit under Boards, the closest section; the other sections have no screens yet.
const CURRENT_NAV = 'boards'

export default function AppShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false)
  return (
    <div className="app-shell">
      <div aria-hidden="true" dangerouslySetInnerHTML={{ __html: sprite }} />
      <nav id="app-nav" className="app-nav" aria-label="Main" data-open={menuOpen ? '' : undefined}>
        <a className="app-brand" href="#/">
          <span className="app-brand-mark" aria-hidden="true">
            P
          </span>
          <span>Product</span>
        </a>
        {NAV.map((item) => (
          <a
            key={item.id}
            className="app-nav-item"
            href="#/"
            aria-current={item.id === CURRENT_NAV ? 'page' : undefined}
          >
            <Icon name={item.icon} />
            <span className="app-nav-label">{item.label}</span>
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
            onClick={() => setMenuOpen(!menuOpen)}
          >
            Menu
          </button>
          <div className="app-header-spacer" />
        </header>
        <main className="app-content">{children}</main>
      </div>
    </div>
  )
}
