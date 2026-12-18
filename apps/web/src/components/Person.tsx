import type { PersonRef } from '../api/defects'
import { initials } from '../format'

export default function Person({ person }: { person: PersonRef | null }) {
  if (!person) return <span className="who is-none">Unassigned</span>
  return (
    <span className="who">
      <span className="avatar" aria-hidden="true">
        {initials(person.name)}
      </span>
      {person.name}
    </span>
  )
}
