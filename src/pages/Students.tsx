import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { must, useData } from '../lib/useData'
import { useRole } from '../lib/auth'
import type { Student } from '../lib/types'
import { Badge, Empty, ErrorBox, Field, Loading, Modal, PageHeader } from '../components/ui'

export default function Students() {
  const { isAdmin } = useRole()
  const { data, error, loading, reload } = useData(async () =>
    must(await supabase.from('students').select('*').order('last_name').order('first_name')) as Student[],
  )
  const [q, setQ] = useState('')
  const [showInactive, setShowInactive] = useState(false)
  const [adding, setAdding] = useState(false)

  const rows = useMemo(() => {
    const needle = q.toLowerCase()
    return (data ?? []).filter((s) =>
      (showInactive || s.active) &&
      `${s.first_name} ${s.last_name} ${s.email ?? ''} ${s.guardian_name ?? ''}`.toLowerCase().includes(needle),
    )
  }, [data, q, showInactive])

  return (
    <div>
      <PageHeader
        title="Students"
        subtitle={isAdmin ? 'The full student roster.' : 'Students in your classes.'}
        actions={isAdmin && <button className="btn-primary" onClick={() => setAdding(true)}>+ Add student</button>}
      />
      <ErrorBox error={error} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input className="input max-w-xs" placeholder="Search name, email, guardian…" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="flex items-center gap-2 text-sm text-stone-600">
          <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} /> Show inactive
        </label>
        <span className="text-sm text-stone-500">{rows.length} shown</span>
      </div>
      {loading ? <Loading /> : rows.length === 0 ? <Empty>No students yet.</Empty> : (
        <div className="card overflow-x-auto p-0">
          <table className="table">
            <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Guardian</th><th>Login</th><th></th></tr></thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id} className="hover:bg-stone-50">
                  <td><Link className="font-medium text-indigo-700 hover:underline" to={`/students/${s.id}`}>{s.last_name}, {s.first_name}</Link></td>
                  <td>{s.email ?? '—'}</td>
                  <td>{s.phone ?? '—'}</td>
                  <td>{s.guardian_name ?? '—'}</td>
                  <td>{s.profile_id ? <Badge value="enrolled" label="linked" /> : <span className="text-xs text-stone-400">not yet</span>}</td>
                  <td>{!s.active && <Badge value="inactive" />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {adding && <StudentForm onClose={() => setAdding(false)} onSaved={() => { setAdding(false); reload() }} />}
    </div>
  )
}

const blank = {
  first_name: '', last_name: '', email: '', phone: '', birthdate: '', guardian_name: '',
  guardian_email: '', guardian_phone: '', address: '', notes: '', active: true,
}

export function StudentForm({ student, onClose, onSaved }: { student?: Student; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState(() => student
    ? Object.fromEntries(Object.entries(blank).map(([k, v]) => [k, (student as unknown as Record<string, unknown>)[k] ?? v])) as typeof blank
    : blank)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof blank) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const payload = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, typeof v === 'string' ? v.trim() || null : v]))
    const res = student
      ? await supabase.from('students').update(payload).eq('id', student.id)
      : await supabase.from('students').insert(payload)
    setBusy(false)
    if (res.error) {
      setError(res.error.message.includes('students_email_key') ? 'Another student already uses that email.' : res.error.message)
      return
    }
    onSaved()
  }

  return (
    <Modal title={student ? 'Edit student' : 'Add student'} onClose={onClose} wide>
      <ErrorBox error={error} />
      <form onSubmit={save} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="First name *"><input className="input" required value={f.first_name} onChange={set('first_name')} /></Field>
        <Field label="Last name *"><input className="input" required value={f.last_name} onChange={set('last_name')} /></Field>
        <Field label="Email (used to sign in)"><input className="input" type="email" value={f.email ?? ''} onChange={set('email')} /></Field>
        <Field label="Phone"><input className="input" value={f.phone ?? ''} onChange={set('phone')} /></Field>
        <Field label="Birthdate"><input className="input" type="date" value={f.birthdate ?? ''} onChange={set('birthdate')} /></Field>
        <Field label="Address"><input className="input" value={f.address ?? ''} onChange={set('address')} /></Field>
        <Field label="Parent / guardian"><input className="input" value={f.guardian_name ?? ''} onChange={set('guardian_name')} /></Field>
        <Field label="Guardian email"><input className="input" type="email" value={f.guardian_email ?? ''} onChange={set('guardian_email')} /></Field>
        <Field label="Guardian phone"><input className="input" value={f.guardian_phone ?? ''} onChange={set('guardian_phone')} /></Field>
        <Field label="Status">
          <select className="input" value={f.active ? 'y' : 'n'} onChange={(e) => setF({ ...f, active: e.target.value === 'y' })}>
            <option value="y">Active</option><option value="n">Inactive</option>
          </select>
        </Field>
        <Field label="Notes (staff only)" className="sm:col-span-2"><textarea className="input" rows={3} value={f.notes ?? ''} onChange={set('notes')} /></Field>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={busy}>Save</button>
        </div>
      </form>
    </Modal>
  )
}
