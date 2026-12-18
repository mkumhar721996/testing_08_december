import { useCallback, useEffect, useState } from 'react'
import {
  ApiError,
  assignTask,
  getEmployee,
  listEmployees,
  listTasks,
  startOnboarding,
  type Employee,
  type Task,
} from '../api'
import { friendlyDate, fullDate } from '../dates'
import AssignTaskModal from './AssignTaskModal'
import { Icon } from './AppShell'

type Props = { employeeId: number; onToast?: (message: string) => void }

function DateText({ value }: { value: string }) {
  return <span title={fullDate(value)}>{friendlyDate(value)}</span>
}

export default function HireRecord({ employeeId, onToast }: Props) {
  const [employee, setEmployee] = useState<Employee | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [managerName, setManagerName] = useState('')
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [starting, setStarting] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [assigning, setAssigning] = useState(false)
  const [assignError, setAssignError] = useState<string | null>(null)
  const [startError, setStartError] = useState<string | null>(null)

  const load = useCallback(() => {
    setState('loading')
    Promise.all([getEmployee(employeeId), listTasks(employeeId)])
      .then(([loaded, loadedTasks]) => {
        setEmployee(loaded)
        setTasks(loadedTasks)
        setState('ready')
        if (loaded.manager_id !== null) {
          listEmployees()
            .then((all) => setManagerName(all.find((m) => m.id === loaded.manager_id)?.name ?? ''))
            .catch(() => undefined)
        }
      })
      .catch(() => setState('failed'))
  }, [employeeId])

  useEffect(load, [load])

  if (state === 'loading') {
    return (
      <div className="page" aria-busy="true">
        <div className="skeleton" style={{ height: 'var(--control-height-lg)' }} />
        <div className="skeleton" style={{ height: 'var(--density-row-height)' }} />
        <div className="skeleton" style={{ height: 'var(--density-row-height)' }} />
      </div>
    )
  }

  if (state === 'failed' || !employee) {
    return (
      <div className="page">
        <div className="alert alert-danger" role="alert">
          <span>We could not load this record. Try again.</span>
          <button className="btn btn-secondary" type="button" onClick={load}>
            Try again
          </button>
        </div>
      </div>
    )
  }

  const started = employee.onboarding_started_at !== null

  async function start() {
    setStarting(true)
    setStartError(null)
    try {
      setEmployee(await startOnboarding(employeeId))
      setBlocked(false)
      onToast?.('Onboarding started')
    } catch {
      setStartError('Onboarding was not started. Try again in a moment.')
    } finally {
      setStarting(false)
    }
  }

  function openAssign() {
    if (!started) {
      setBlocked(true)
      return
    }
    setAssignError(null)
    setModalOpen(true)
  }

  async function assign(title: string) {
    setAssigning(true)
    setAssignError(null)
    try {
      const task = await assignTask(employeeId, title)
      setTasks((current) => [...current, task])
      setModalOpen(false)
      onToast?.(`Task assigned to ${employee!.name}`)
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setModalOpen(false)
        setBlocked(true)
        setEmployee({ ...employee!, onboarding_started_at: null })
      } else {
        setAssignError('The task was not assigned. Try again in a moment.')
      }
    } finally {
      setAssigning(false)
    }
  }

  return (
    <div className="page">
      <nav aria-label="Breadcrumb">
        <ol className="breadcrumb">
          <li>
            <a href="#/new-hires/new">New hires</a>
          </li>
          <li aria-current="page" className="wrap">
            {employee.name}
          </li>
        </ol>
      </nav>
      <div className="page-header">
        <div className="page-title">
          <h1 className="wrap">{employee.name}</h1>
          <span className="text-muted wrap">
            {employee.job_title}, starts <DateText value={employee.start_date} />
          </span>
        </div>
      </div>
      <div className="page-body stack stack-lg">
        <div className="card">
          <div className="stack">
            <div className="status-row">
              <div className="cluster">
                <h2 className="section-title">Onboarding</h2>
                {started ? <span className="badge badge-success">Started</span> : <span className="badge badge-warning">Not started</span>}
              </div>
              {!started && (
                <button className="btn btn-primary" type="button" disabled={starting} onClick={start}>
                  {starting ? 'Starting…' : 'Start onboarding'}
                </button>
              )}
            </div>
            {startError && (
              <div className="alert alert-danger" role="alert">
                <span>{startError}</span>
              </div>
            )}
            <p className="text-muted">
              {started ? (
                <>
                  Onboarding started on <DateText value={employee.onboarding_started_at!} />. You can assign tasks to {employee.name}.
                </>
              ) : (
                <>Starting onboarding lets you assign tasks to {employee.name}.</>
              )}
            </p>
          </div>
        </div>

        <div className="card">
          <div className="stack">
            <div className="status-row">
              <h2 className="section-title">
                Tasks {tasks.length > 0 && <span className="text-muted">({tasks.length})</span>}
              </h2>
              <button className={`btn ${started ? 'btn-primary' : 'btn-secondary'}`} type="button" onClick={openAssign}>
                <Icon name="plus" />
                Assign task
              </button>
            </div>
            {blocked && (
              <div className="alert alert-warning" role="alert">
                <span>No task was assigned. Start onboarding for {employee.name} first, then assign tasks.</span>
              </div>
            )}
            {tasks.length === 0 ? (
              <div className="empty-state">
                <h3>No tasks assigned yet</h3>
                <p>Assign the first task so {employee.name} has a checklist on day one.</p>
              </div>
            ) : (
              <ul className="task-items" aria-label="Assigned tasks">
                {tasks.map((task) => (
                  <li key={task.id}>
                    <span className="wrap">{task.title}</span>
                    <span className="badge badge-primary">Assigned</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="card">
          <h2 className="section-title" style={{ marginBottom: 'var(--space-2)' }}>
            Details
          </h2>
          <dl className="facts">
            <dt>Work email</dt>
            <dd>{employee.work_email}</dd>
            <dt>Job title</dt>
            <dd>{employee.job_title}</dd>
            <dt>Manager</dt>
            <dd>{managerName}</dd>
            <dt>Start date</dt>
            <dd>
              <span title={fullDate(employee.start_date)}>{fullDate(employee.start_date)}</span>
            </dd>
          </dl>
        </div>
      </div>
      {modalOpen && <AssignTaskModal busy={assigning} error={assignError} onSubmit={assign} onCancel={() => setModalOpen(false)} />}
    </div>
  )
}
