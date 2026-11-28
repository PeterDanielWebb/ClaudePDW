import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { must, useData } from '../lib/useData'
import { useRole } from '../lib/auth'
import type { ClassRow, Enrollment, EnrollmentStatus, Profile, Student } from '../lib/types'
import { date, money, personName, studentName } from '../lib/format'
import { Badge, ErrorBox, Loading, PageHeader } from '../components/ui'
import { ClassForm } from './Classes'

export default function ClassDetail() {
  const { id } = useParams()
  const { isAdmin, isStudent } = useRole()
  const [editing, setEditing] = useState(false)
  const [addId, setAddId] = useState('')
  const [actionError, setActionError] = useState<string | null>(null)

  const { data, error, loading, reload } = useData(async () => {
    const cls = must(await supabase.from('classes').select('*').eq('id', id!).single()) as ClassRow
    const staff = must(await supabase.from('profiles').select('*').in('role', ['admin', 'teacher'])) as Profile[]
    const roster = isStudent ? [] :
      must(await supabase.from('enrollments').select('*, students(*)').eq('class_id', id!)) as (Enrollment & { students: Student })[]
    const allStudents = isAdmin
      ? must(await supabase.from('students').select('*').eq('active', true).order('last_name')) as Student[] : []
    return { cls, staff, roster, allStudents }
  }, [id, isStudent, isAdmin])

  if (loading && !data) return <Loading />
  if (!data) return <ErrorBox error={error} />
  const { cls, staff, roster, allStudents } = data
  const teacher = staff.find((p) => p.id === cls.teacher_id)
  const enrolledIds = new Set(roster.map((r) => r.student_id))
  const activeCount = roster.filter((r) => r.status === 'enrolled').length
  const sorted = [...roster].sort((a, b) => a.students.last_name.localeCompare(b.students.last_name))

  const enroll = async () => {
    if (!addId) return
    const { error } = await supabase.from('enrollments').insert({ class_id: cls.id, student_id: addId })
    if (error) return setActionError(error.message)
    setAddId('')
    reload()
  }
  const setStatus = async (enrollmentId: string, status: EnrollmentStatus) => {
    const { error } = await supabase.from('enrollments').update({ status }).eq('id', enrollmentId)
    if (error) return setActionError(error.message)
    reload()
  }
  const remove = async (enrollmentId: string) => {
    if (!confirm('Remove this student from the class entirely? (Use "withdrawn" to keep a record.)')) return
    const { error } = await supabase.from('enrollments').delete().eq('id', enrollmentId)
    if (error) return setActionError(error.message)
    reload()
  }

  return (
    <div>
      <PageHeader
        title={cls.name}
        subtitle={[cls.term, cls.schedule, cls.location].filter(Boolean).join(' · ') || undefined}
        actions={isAdmin && <button className="btn-secondary" onClick={() => setEditing(true)}>Edit class</button>}
      />
      <ErrorBox error={error || actionError} />
      <div className="grid gap-4 md:grid-cols-3">
        <div className="card space-y-3 text-sm">
          <div><div className="label">Teacher</div>{personName(teacher)}</div>
          <div><div className="label">Dates</div>{date(cls.start_date)} – {date(cls.end_date)}</div>
          <div><div className="label">Tuition</div>{money(cls.tuition_cents)}</div>
          {!isStudent && <div><div className="label">Enrolled</div>{activeCount}{cls.capacity ? ` of ${cls.capacity}` : ''}</div>}
          {cls.description && <div><div className="label">About</div><p className="whitespace-pre-wrap">{cls.description}</p></div>}
          {!cls.active && <Badge value="inactive" />}
        </div>
        {!isStudent && (
          <div className="card p-0 md:col-span-2">
            <h2 className="px-4 pt-4 font-semibold">Roster</h2>
            {isAdmin && (
              <div className="flex gap-2 px-4 pt-3">
                <select className="input" value={addId} onChange={(e) => setAddId(e.target.value)}>
                  <option value="">Add a student…</option>
                  {allStudents.filter((s) => !enrolledIds.has(s.id)).map((s) => (
                    <option key={s.id} value={s.id}>{s.last_name}, {s.first_name}</option>
                  ))}
                </select>
                <button className="btn-primary" onClick={enroll} disabled={!addId}>Enroll</button>
              </div>
            )}
            {sorted.length === 0 ? <div className="p-4 text-sm text-stone-500">No students enrolled yet.</div> : (
              <table className="table mt-3">
                <thead><tr><th>Student</th><th>Email</th><th>Phone</th><th>Status</th>{isAdmin && <th></th>}</tr></thead>
                <tbody>
                  {sorted.map((r) => (
                    <tr key={r.id}>
                      <td><Link className="text-indigo-700 hover:underline" to={`/students/${r.student_id}`}>{studentName(r.students)}</Link></td>
                      <td>{r.students.email ?? '—'}</td>
                      <td>{r.students.phone ?? '—'}</td>
                      <td>
                        {isAdmin ? (
                          <select className="input py-1" value={r.status} onChange={(e) => setStatus(r.id, e.target.value as EnrollmentStatus)}>
                            <option value="enrolled">Enrolled</option>
                            <option value="completed">Completed</option>
                            <option value="withdrawn">Withdrawn</option>
                          </select>
                        ) : <Badge value={r.status} />}
                      </td>
                      {isAdmin && <td><button className="text-xs text-red-600 hover:underline" onClick={() => remove(r.id)}>Remove</button></td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
      {editing && <ClassForm cls={cls} staff={staff} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); reload() }} />}
    </div>
  )
}
