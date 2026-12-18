import type { DefectSummary } from '../api/defects'
import { fullDate, parseTimestamp, relativeTime } from '../format'
import { detailHash } from '../router'
import { SeverityBadge, StatusBadge } from './DefectBadges'
import Person from './Person'

export default function DefectTable({ defects }: { defects: DefectSummary[] }) {
  return (
    <table className="dtable">
      <caption className="field-hint">Defects, newest first</caption>
      <thead>
        <tr>
          <th scope="col">ID</th>
          <th scope="col">Title</th>
          <th scope="col">Severity</th>
          <th scope="col">Status</th>
          <th scope="col">Reporter</th>
          <th scope="col">Assignee</th>
          <th scope="col">Logged</th>
        </tr>
      </thead>
      <tbody>
        {defects.map((d) => {
          const logged = parseTimestamp(d.created_at)
          return (
            <tr key={d.id}>
              <td className="t-id mono">{d.key}</td>
              <td className="t-title">
                <a href={detailHash(d.id)}>{d.title}</a>
              </td>
              <td data-label="Severity">
                <SeverityBadge severity={d.severity} />
              </td>
              <td data-label="Status">
                <StatusBadge status={d.status} />
              </td>
              <td data-label="Reporter">
                <Person person={d.reporter} />
              </td>
              <td data-label="Assignee">
                <Person person={d.assignee} />
              </td>
              <td className="t-time" data-label="Logged">
                <time dateTime={logged.toISOString()} title={fullDate(logged)}>
                  {relativeTime(logged)}
                </time>
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
