import { useState } from 'react'
import type { Project } from '../api/defects'
import Icon from './Icon'

type Props = {
  projects: Project[]
  currentId: number
  onSelect: (projectId: number) => void
}

export default function ProjectSwitcher({ projects, currentId, onSelect }: Props) {
  const [open, setOpen] = useState(false)
  const current = projects.find((p) => p.id === currentId)
  return (
    <div className="proj-wrap">
      <button
        type="button"
        className="btn btn-secondary"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon name="kanban" />
        <span>{current?.name ?? 'Choose a project'}</span>
      </button>
      {open && (
        <div className="proj-pop" role="menu" aria-label="Your projects">
          {projects.map((p) => (
            <button
              key={p.id}
              type="button"
              role="menuitemradio"
              aria-checked={p.id === currentId}
              onClick={() => {
                setOpen(false)
                onSelect(p.id)
              }}
            >
              {p.name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
