import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { must, useData } from '../lib/useData'
import { useRole } from '../lib/auth'
import type { ClassRow, Enrollment, Student } from '../lib/types'
import { date, money, studentName } from '../lib/format'
import { Badge, Empty, ErrorBox, Loading, PageHeader } from '../components/ui'
import { StudentForm } from './Students'
import { invoiceDisplayStatus, invoiceTotal, type InvoiceWithItems } from './Invoices'

export default function StudentDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isAdmin } = useRole()
  const [editing, setEditing] = useState(false)
  const { data, error, loading, reload } = useData(async () => {
    const student = must(await supabase.from('students').select('*').eq('id', id!).single()) as Student
    const enrollments = must(await supabase.from('enrollments').select('*, classes(*)').eq('student_id', id!)) as (Enrollment & { classes: ClassRow })[]
    const invoices = isAdmin
      ? must(await supabase.from('invoices').select('*, invoice_items(amount_cents)').eq('student_id', id!).order('issue_date', { ascending: false })) as InvoiceWithItems[]
      : []
    return { student, enrollments, invoices }
  }, [id, isAdmin])

  if (loading && !data) return <Loading />
  if (!data) return <ErrorBox error={error} />
  const { student: s, enrollments, invoices } = data
  const balance = invoices.filter((i) => i.status === 'sent').reduce((sum, i) => sum + invoiceTotal(i), 0)

  return (
    <div>
      <PageHeader
        title={studentName(s)}
        subtitle={<>{s.active ? 'Active student' : 'Inactive'}{s.profile_id ? ' · has a login' : ' · no login yet'}</>}
        actions={isAdmin && <>
          <button className="btn-secondary" onClick={() => setEditing(true)}>Edit</button>
          <button className="btn-primary" onClick={() => navigate(`/invoices?new=${s.id}`)}>New invoice</button>
        </>}
      />
      <ErrorBox error={error} />
      <div className="grid gap-4 md:grid-cols-3">
        <div className="card space-y-2 text-sm md:col-span-1">
          <Info label="Email" value={s.email} />
          <Info label="Phone" value={s.phone} />
          <Info label="Birthdate" value={s.birthdate && date(s.birthdate)} />
          <Info label="Address" value={s.address} />
          <Info label="Guardian" value={s.guardian_name} />
          <Info label="Guardian email" value={s.guardian_email} />
          <Info label="Guardian phone" value={s.guardian_phone} />
          {s.notes && <Info label="Notes" value={s.notes} />}
        </div>
        <div className="space-y-4 md:col-span-2">
          <div className="card p-0">
            <h2 className="px-4 pt-4 font-semibold">Classes</h2>
            {enrollments.length === 0 ? <div className="p-4 text-sm text-stone-500">Not enrolled in any classes.</div> : (
              <table className="table mt-2">
                <tbody>
                  {enrollments.map((e) => (
                    <tr key={e.id}>
                      <td><Link className="text-indigo-700 hover:underline" to={`/classes/${e.class_id}`}>{e.classes.name}</Link></td>
                      <td className="text-stone-500">{e.classes.term}</td>
                      <td><Badge value={e.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          {isAdmin && (
            <div className="card p-0">
              <div className="flex items-center justify-between px-4 pt-4">
                <h2 className="font-semibold">Invoices</h2>
                <span className="text-sm">Balance due: <strong>{money(balance)}</strong></span>
              </div>
              {invoices.length === 0 ? <div className="p-4"><Empty>No invoices yet.</Empty></div> : (
                <table className="table mt-2">
                  <tbody>
                    {invoices.map((i) => (
                      <tr key={i.id}>
                        <td><Link className="text-indigo-700 hover:underline" to={`/invoices/${i.id}`}>#{i.number}</Link></td>
                        <td>{date(i.issue_date)}</td>
                        <td>{money(invoiceTotal(i))}</td>
                        <td><Badge value={invoiceDisplayStatus(i)} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </div>
      {editing && <StudentForm student={s} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); reload() }} />}
    </div>
  )
}

function Info({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div>
      <div className="label">{label}</div>
      <div className="whitespace-pre-wrap">{value || '—'}</div>
    </div>
  )
}
