import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { must, useData } from '../lib/useData'
import { useAuth, useRole } from '../lib/auth'
import type { Profile, Task, TaskStatus } from '../lib/types'
import { date, personName, today } from '../lib/format'
import { Badge, Empty, ErrorBox, Field, Loading, Modal, PageHeader } from '../components/ui'

const COLUMNS: { status: TaskStatus; label: string }[] = [
  { status: 'todo', label: 'To do' },
  { status: 'in_progress', label: 'In progress' },
  { status: 'done', label: 'Done' },
]

export default function Tasks() {
  const { isStaff } = useRole()
  const { profile } = useAuth()
  const [assignee, setAssignee] = useState<string>(isStaff ? 'all' : profile!.id)
  const [editing, setEditing] = useState<Task | 'new' | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const { data, error, loading, reload } = useData(async () => {
    const tasks = must(await supabase.from('tasks').select('*').order('due_date', { nullsFirst: false }).order('created_at')) as Task[]
    const team = must(await supabase.from('profiles').select('*').in('role', ['admin', 'teacher', 'intern']).order('full_name')) as Profile[]
    return { tasks, team }
  })

  const team = data?.team ?? []
  const byId = new Map(team.map((p) => [p.id, p]))
  const tasks = (data?.tasks ?? []).filter((t) =>
    assignee === 'all' || (assignee === 'unassigned' ? !t.assigned_to : t.assigned_to === assignee))

  const move = async (t: Task, status: TaskStatus) => {
    const { error } = await supabase.from('tasks').update({ status }).eq('id', t.id)
    if (error) return setActionError(error.message)
    reload()
  }

  return (
    <div>
      <PageHeader
        title={isStaff ? 'Tasks' : 'My To-Do'}
        subtitle={isStaff ? 'Assign and track work for interns and staff.' : 'Tasks assigned to you.'}
        actions={isStaff && <button className="btn-primary" onClick={() => setEditing('new')}>+ New task</button>}
      />
      <ErrorBox error={error || actionError} />
      {isStaff && (
        <div className="mb-4 max-w-xs">
          <select className="input" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
            <option value="all">Everyone</option>
            <option value={profile!.id}>Assigned to me</option>
            <option value="unassigned">Unassigned</option>
            {team.filter((p) => p.id !== profile!.id).map((p) => <option key={p.id} value={p.id}>{personName(p)} ({p.role})</option>)}
          </select>
        </div>
      )}
      {loading && !data ? <Loading /> : (
        <div className="grid gap-4 md:grid-cols-3">
          {COLUMNS.map((col) => {
            const list = tasks.filter((t) => t.status === col.status)
            return (
              <div key={col.status} className="rounded-lg bg-stone-100 p-3">
                <div className="mb-3 flex items-center justify-between px-1">
                  <h2 className="text-sm font-semibold">{col.label}</h2>
                  <span className="text-xs text-stone-500">{list.length}</span>
                </div>
                <div className="space-y-2">
                  {list.length === 0 && <Empty>Nothing here</Empty>}
                  {list.map((t) => {
                    const overdue = t.status !== 'done' && t.due_date && t.due_date < today()
                    return (
                      <div key={t.id} className="card p-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className={`font-medium ${t.status === 'done' ? 'text-stone-400 line-through' : ''}`}>{t.title}</div>
                          {isStaff && <button className="text-xs text-indigo-700 hover:underline" onClick={() => setEditing(t)}>Edit</button>}
                        </div>
                        {t.description && <p className="mt-1 whitespace-pre-wrap text-sm text-stone-600">{t.description}</p>}
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-stone-500">
                          {t.due_date && <span className={overdue ? 'font-semibold text-red-600' : ''}>Due {date(t.due_date)}</span>}
                          {isStaff && <span>· {t.assigned_to ? personName(byId.get(t.assigned_to)) : 'Unassigned'}</span>}
                        </div>
                        <div className="mt-2 flex gap-1">
                          {COLUMNS.filter((c) => c.status !== t.status).map((c) => (
                            <button key={c.status} className="rounded border border-stone-200 px-2 py-0.5 text-xs hover:bg-stone-100" onClick={() => move(t, c.status)}>
                              → {c.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}
      {editing && <TaskForm task={editing === 'new' ? undefined : editing} team={team}
        onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload() }} />}
    </div>
  )
}

function TaskForm({ task, team, onClose, onSaved }: { task?: Task; team: Profile[]; onClose: () => void; onSaved: () => void }) {
  const [title, setTitle] = useState(task?.title ?? '')
  const [description, setDescription] = useState(task?.description ?? '')
  const [assignedTo, setAssignedTo] = useState(task?.assigned_to ?? '')
  const [due, setDue] = useState(task?.due_date ?? '')
  const [error, setError] = useState<string | null>(null)

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const payload = { title: title.trim(), description: description || null, assigned_to: assignedTo || null, due_date: due || null }
    const res = task ? await supabase.from('tasks').update(payload).eq('id', task.id) : await supabase.from('tasks').insert(payload)
    if (res.error) return setError(res.error.message)
    onSaved()
  }
  const remove = async () => {
    if (!task || !confirm('Delete this task?')) return
    const { error } = await supabase.from('tasks').delete().eq('id', task.id)
    if (error) return setError(error.message)
    onSaved()
  }

  return (
    <Modal title={task ? 'Edit task' : 'New task'} onClose={onClose}>
      <ErrorBox error={error} />
      <form onSubmit={save} className="space-y-4">
        <Field label="Task *"><input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Field label="Details"><textarea className="input" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Assign to">
            <select className="input" value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)}>
              <option value="">— Unassigned —</option>
              {team.map((p) => <option key={p.id} value={p.id}>{personName(p)} ({p.role})</option>)}
            </select>
          </Field>
          <Field label="Due date"><input className="input" type="date" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
        </div>
        {task && <div className="text-xs text-stone-500">Status: <Badge value={task.status} /></div>}
        <div className="flex justify-between gap-2">
          {task ? <button type="button" className="btn-danger" onClick={remove}>Delete</button> : <span />}
          <div className="flex gap-2">
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button className="btn-primary">Save</button>
          </div>
        </div>
      </form>
    </Modal>
  )
}
