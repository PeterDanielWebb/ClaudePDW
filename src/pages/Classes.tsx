import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { must, useData } from '../lib/useData'
import { useAuth, useRole } from '../lib/auth'
import type { ClassRow, Profile } from '../lib/types'
import { fromCents, money, personName, toCents } from '../lib/format'
import { Badge, Empty, ErrorBox, Field, Loading, Modal, PageHeader } from '../components/ui'

type ClassWithCount = ClassRow & { enrollments: { count: number }[] }

export default function Classes() {
  const { isAdmin, isStudent, isTeacher } = useRole()
  const { profile } = useAuth()
  const [adding, setAdding] = useState(false)
  const [showInactive, setShowInactive] = useState(false)
  const { data, error, loading, reload } = useData(async () => {
    const classes = must(await supabase.from('classes').select('*, enrollments(count)').order('name')) as ClassWithCount[]
    const staff = must(await supabase.from('profiles').select('*').in('role', ['admin', 'teacher'])) as Profile[]
    let mine: string[] = []
    if (isStudent) {
      const rows = must(await supabase.from('enrollments').select('class_id').eq('status', 'enrolled')) as { class_id: string }[]
      mine = rows.map((r) => r.class_id)
    }
    return { classes, staff, mine }
  }, [isStudent])

  if (loading && !data) return <Loading />
  const staffById = new Map((data?.staff ?? []).map((p) => [p.id, p]))
  const visible = (data?.classes ?? []).filter((c) => showInactive || c.active)
  const myClasses = isStudent ? visible.filter((c) => data!.mine.includes(c.id))
    : isTeacher ? visible.filter((c) => c.teacher_id === profile?.id) : []
  const others = isAdmin ? visible : visible.filter((c) => !myClasses.includes(c))

  const table = (rows: ClassWithCount[]) => rows.length === 0 ? <Empty>No classes.</Empty> : (
    <div className="card overflow-x-auto p-0">
      <table className="table">
        <thead><tr><th>Class</th><th>Term</th><th>Schedule</th><th>Teacher</th>{!isStudent && <th>Enrolled</th>}<th>Tuition</th><th></th></tr></thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.id} className="hover:bg-stone-50">
              <td><Link className="font-medium text-indigo-700 hover:underline" to={`/classes/${c.id}`}>{c.name}</Link></td>
              <td>{c.term ?? '—'}</td>
              <td>{c.schedule ?? '—'}</td>
              <td>{personName(staffById.get(c.teacher_id ?? ''))}</td>
              {!isStudent && <td>{c.enrollments[0]?.count ?? 0}{c.capacity ? ` / ${c.capacity}` : ''}</td>}
              <td>{money(c.tuition_cents)}</td>
              <td>{!c.active && <Badge value="inactive" />}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )

  return (
    <div>
      <PageHeader
        title={isStudent ? 'My Classes' : 'Classes'}
        actions={isAdmin && <button className="btn-primary" onClick={() => setAdding(true)}>+ Add class</button>}
      />
      <ErrorBox error={error} />
      {!isStudent && (
        <label className="mb-4 flex items-center gap-2 text-sm text-stone-600">
          <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} /> Show inactive classes
        </label>
      )}
      {(isStudent || isTeacher) && (
        <section className="mb-8">
          <h2 className="mb-2 font-semibold">{isStudent ? "Classes you're enrolled in" : 'Classes you teach'}</h2>
          {table(myClasses)}
        </section>
      )}
      <section>
        {(isStudent || isTeacher) && <h2 className="mb-2 font-semibold">{isStudent ? 'All classes offered' : 'Other classes'}</h2>}
        {table(others)}
      </section>
      {adding && <ClassForm staff={data?.staff ?? []} onClose={() => setAdding(false)} onSaved={() => { setAdding(false); reload() }} />}
    </div>
  )
}

export function ClassForm({ cls, staff, onClose, onSaved }: { cls?: ClassRow; staff: Profile[]; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({
    name: cls?.name ?? '', description: cls?.description ?? '', teacher_id: cls?.teacher_id ?? '',
    term: cls?.term ?? '', schedule: cls?.schedule ?? '', location: cls?.location ?? '',
    start_date: cls?.start_date ?? '', end_date: cls?.end_date ?? '',
    tuition: cls ? fromCents(cls.tuition_cents) : '', capacity: cls?.capacity?.toString() ?? '', active: cls?.active ?? true,
  })
  const [error, setError] = useState<string | null>(null)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const tuition_cents = toCents(f.tuition || '0')
    if (tuition_cents === null || tuition_cents < 0) return setError('Tuition must be a dollar amount.')
    const payload = {
      name: f.name.trim(), description: f.description || null, teacher_id: f.teacher_id || null,
      term: f.term || null, schedule: f.schedule || null, location: f.location || null,
      start_date: f.start_date || null, end_date: f.end_date || null, tuition_cents,
      capacity: f.capacity ? Number(f.capacity) : null, active: f.active,
    }
    const res = cls ? await supabase.from('classes').update(payload).eq('id', cls.id) : await supabase.from('classes').insert(payload)
    if (res.error) return setError(res.error.message)
    onSaved()
  }

  return (
    <Modal title={cls ? 'Edit class' : 'Add class'} onClose={onClose} wide>
      <ErrorBox error={error} />
      <form onSubmit={save} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Class name *" className="sm:col-span-2"><input className="input" required value={f.name} onChange={set('name')} /></Field>
        <Field label="Teacher">
          <select className="input" value={f.teacher_id} onChange={set('teacher_id')}>
            <option value="">— None —</option>
            {staff.map((p) => <option key={p.id} value={p.id}>{personName(p)}</option>)}
          </select>
        </Field>
        <Field label="Term"><input className="input" placeholder="Spring 2027" value={f.term} onChange={set('term')} /></Field>
        <Field label="Schedule"><input className="input" placeholder="Tuesdays 6:30–8:00pm" value={f.schedule} onChange={set('schedule')} /></Field>
        <Field label="Location"><input className="input" value={f.location} onChange={set('location')} /></Field>
        <Field label="Start date"><input className="input" type="date" value={f.start_date} onChange={set('start_date')} /></Field>
        <Field label="End date"><input className="input" type="date" value={f.end_date} onChange={set('end_date')} /></Field>
        <Field label="Tuition ($)"><input className="input" inputMode="decimal" placeholder="150.00" value={f.tuition} onChange={set('tuition')} /></Field>
        <Field label="Capacity"><input className="input" type="number" min={1} value={f.capacity} onChange={set('capacity')} /></Field>
        <Field label="Description" className="sm:col-span-2"><textarea className="input" rows={3} value={f.description} onChange={set('description')} /></Field>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> Active (shown to students)
        </label>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary">Save</button>
        </div>
      </form>
    </Modal>
  )
}
