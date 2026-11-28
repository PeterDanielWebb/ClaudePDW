import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { must, useData } from '../lib/useData'
import { useRole } from '../lib/auth'
import type { ClassRow, Enrollment, Invoice, InvoiceItem, Student } from '../lib/types'
import { addDays, date, fromCents, money, studentName, toCents, today } from '../lib/format'
import { Badge, Empty, ErrorBox, Field, Loading, Modal, PageHeader, StatCard } from '../components/ui'

export type InvoiceWithItems = Invoice & { invoice_items: Pick<InvoiceItem, 'amount_cents'>[] }

export const invoiceTotal = (i: { invoice_items: Pick<InvoiceItem, 'amount_cents'>[] }) =>
  i.invoice_items.reduce((sum, it) => sum + it.amount_cents, 0)

export const invoiceDisplayStatus = (i: Invoice) =>
  i.status === 'sent' && i.due_date && i.due_date < today() ? 'overdue' : i.status

type Row = InvoiceWithItems & { students: Pick<Student, 'id' | 'first_name' | 'last_name'> }
const FILTERS = ['open', 'overdue', 'draft', 'paid', 'void', 'all'] as const

export default function Invoices() {
  const { isAdmin } = useRole()
  const [params, setParams] = useSearchParams()
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>(isAdmin ? 'open' : 'all')
  const [q, setQ] = useState('')
  const newFor = isAdmin ? params.get('new') : null
  const [creating, setCreating] = useState(newFor !== null)
  useEffect(() => { if (newFor !== null) setCreating(true) }, [newFor])

  const { data, error, loading } = useData(async () =>
    must(await supabase.from('invoices')
      .select('*, invoice_items(amount_cents), students(id, first_name, last_name)')
      .order('number', { ascending: false })) as Row[],
  )

  const rows = useMemo(() => (data ?? []).filter((i) => {
    const st = invoiceDisplayStatus(i)
    const match = filter === 'all' || (filter === 'open' ? i.status === 'sent' : st === filter)
    return match && `${studentName(i.students)} ${i.number}`.toLowerCase().includes(q.toLowerCase())
  }), [data, filter, q])

  const outstanding = (data ?? []).filter((i) => i.status === 'sent')
  const overdue = outstanding.filter((i) => invoiceDisplayStatus(i) === 'overdue')
  const yearStart = `${new Date().getFullYear()}-01-01`
  const paidThisYear = (data ?? []).filter((i) => i.status === 'paid' && (i.paid_at ?? '') >= yearStart)
  const sum = (list: Row[]) => list.reduce((s, i) => s + invoiceTotal(i), 0)

  const closeCreate = () => {
    setCreating(false)
    if (newFor !== null) { params.delete('new'); setParams(params, { replace: true }) }
  }

  return (
    <div>
      <PageHeader
        title={isAdmin ? 'Invoices' : 'My Invoices'}
        subtitle={isAdmin ? 'Create invoices here; families pay through your Zeffy link, then you mark them paid.' : undefined}
        actions={isAdmin && <button className="btn-primary" onClick={() => setCreating(true)}>+ New invoice</button>}
      />
      <ErrorBox error={error} />
      {isAdmin ? (
        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <StatCard label="Outstanding" value={money(sum(outstanding))} hint={`${outstanding.length} invoice(s)`} />
          <StatCard label="Overdue" value={money(sum(overdue))} hint={`${overdue.length} invoice(s)`} />
          <StatCard label={`Paid in ${new Date().getFullYear()}`} value={money(sum(paidThisYear))} hint={`${paidThisYear.length} invoice(s)`} />
        </div>
      ) : (
        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <StatCard label="Balance due" value={money(sum(outstanding))} hint={overdue.length ? `${overdue.length} overdue` : undefined} />
        </div>
      )}
      {isAdmin && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {FILTERS.map((f) => (
            <button key={f} className={filter === f ? 'btn-primary' : 'btn-secondary'} onClick={() => setFilter(f)}>
              {f[0].toUpperCase() + f.slice(1)}
            </button>
          ))}
          <input className="input ml-auto max-w-xs" placeholder="Search student or #" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      )}
      {loading ? <Loading /> : rows.length === 0 ? <Empty>No invoices here.</Empty> : (
        <div className="card overflow-x-auto p-0">
          <table className="table">
            <thead><tr><th>#</th>{isAdmin && <th>Student</th>}<th>Issued</th><th>Due</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>
              {rows.map((i) => (
                <tr key={i.id} className="hover:bg-stone-50">
                  <td><Link className="font-medium text-indigo-700 hover:underline" to={`/invoices/${i.id}`}>#{i.number}</Link></td>
                  {isAdmin && <td>{studentName(i.students)}</td>}
                  <td>{date(i.issue_date)}</td>
                  <td>{date(i.due_date)}</td>
                  <td>{money(invoiceTotal(i))}</td>
                  <td><Badge value={invoiceDisplayStatus(i)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {creating && <NewInvoice initialStudent={newFor ?? ''} onClose={closeCreate} />}
    </div>
  )
}

interface Line { description: string; amount: string; class_id: string | null }

function NewInvoice({ initialStudent, onClose }: { initialStudent: string; onClose: () => void }) {
  const navigate = useNavigate()
  const [studentId, setStudentId] = useState(initialStudent)
  const [issue, setIssue] = useState(today())
  const [due, setDue] = useState(addDays(today(), 30))
  const [notes, setNotes] = useState('')
  const [lines, setLines] = useState<Line[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const { data: students } = useData(async () =>
    must(await supabase.from('students').select('*').eq('active', true).order('last_name')) as Student[])

  // Prefill line items from the student's current enrollments.
  useEffect(() => {
    if (!studentId) { setLines([]); return }
    supabase.from('enrollments').select('*, classes(*)').eq('student_id', studentId).eq('status', 'enrolled')
      .then(({ data }) => {
        const rows = (data ?? []) as (Enrollment & { classes: ClassRow })[]
        setLines(rows.filter((r) => r.classes.tuition_cents > 0).map((r) => ({
          description: `${r.classes.name}${r.classes.term ? ` — ${r.classes.term}` : ''}`,
          amount: fromCents(r.classes.tuition_cents),
          class_id: r.class_id,
        })))
      })
  }, [studentId])

  const total = lines.reduce((s, l) => s + (toCents(l.amount) ?? 0), 0)
  const update = (idx: number, patch: Partial<Line>) => setLines(lines.map((l, i) => (i === idx ? { ...l, ...patch } : l)))

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!studentId) return setError('Choose a student.')
    if (lines.length === 0) return setError('Add at least one line item.')
    if (lines.some((l) => !l.description.trim() || toCents(l.amount) === null)) return setError('Every line needs a description and amount.')
    setBusy(true)
    const { data: inv, error } = await supabase.from('invoices')
      .insert({ student_id: studentId, issue_date: issue, due_date: due || null, notes: notes || null })
      .select().single()
    if (error || !inv) { setBusy(false); return setError(error?.message ?? 'Could not create invoice') }
    const { error: itemErr } = await supabase.from('invoice_items').insert(lines.map((l, i) => ({
      invoice_id: inv.id, description: l.description.trim(), amount_cents: toCents(l.amount)!, class_id: l.class_id, position: i,
    })))
    setBusy(false)
    if (itemErr) return setError(itemErr.message)
    navigate(`/invoices/${inv.id}`)
  }

  return (
    <Modal title="New invoice" onClose={onClose} wide>
      <ErrorBox error={error} />
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Student *" className="sm:col-span-3">
            <select className="input" value={studentId} onChange={(e) => setStudentId(e.target.value)} required>
              <option value="">Choose…</option>
              {(students ?? []).map((s) => <option key={s.id} value={s.id}>{s.last_name}, {s.first_name}</option>)}
            </select>
          </Field>
          <Field label="Issue date"><input className="input" type="date" value={issue} onChange={(e) => setIssue(e.target.value)} /></Field>
          <Field label="Due date"><input className="input" type="date" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
        </div>
        <div>
          <div className="label">Line items <span className="normal-case text-stone-400">(use a negative amount for scholarships or discounts)</span></div>
          <div className="space-y-2">
            {lines.map((l, i) => (
              <div key={i} className="flex gap-2">
                <input className="input" placeholder="Description" value={l.description} onChange={(e) => update(i, { description: e.target.value })} />
                <input className="input w-32" inputMode="decimal" placeholder="0.00" value={l.amount} onChange={(e) => update(i, { amount: e.target.value })} />
                <button type="button" className="btn-secondary" onClick={() => setLines(lines.filter((_, j) => j !== i))} aria-label="Remove line">×</button>
              </div>
            ))}
          </div>
          <button type="button" className="btn-secondary mt-2" onClick={() => setLines([...lines, { description: '', amount: '', class_id: null }])}>+ Add line</button>
          <div className="mt-3 text-right font-semibold">Total: {money(total)}</div>
        </div>
        <Field label="Notes (shown on invoice)"><textarea className="input" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={busy}>Create draft</button>
        </div>
      </form>
    </Modal>
  )
}
