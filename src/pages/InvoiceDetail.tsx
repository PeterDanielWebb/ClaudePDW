import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { must, useData } from '../lib/useData'
import { useRole } from '../lib/auth'
import type { Invoice, InvoiceItem, InvoiceStatus, Settings, Student } from '../lib/types'
import { date, fromCents, money, studentName, toCents, today } from '../lib/format'
import { Badge, ErrorBox, Field, Loading, Modal, PageHeader } from '../components/ui'
import { invoiceDisplayStatus } from './Invoices'

export default function InvoiceDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isAdmin } = useRole()
  const [actionError, setActionError] = useState<string | null>(null)
  const [paying, setPaying] = useState(false)
  const [editing, setEditing] = useState(false)

  const { data, error, loading, reload } = useData(async () => {
    const invoice = must(await supabase.from('invoices').select('*, students(*)').eq('id', id!).single()) as Invoice & { students: Student }
    const items = must(await supabase.from('invoice_items').select('*').eq('invoice_id', id!).order('position')) as InvoiceItem[]
    const settings = must(await supabase.from('settings').select('*').single()) as Settings
    return { invoice, items, settings }
  }, [id])

  if (loading && !data) return <Loading />
  if (!data) return <ErrorBox error={error} />
  const { invoice: inv, items, settings } = data
  const s = inv.students
  const total = items.reduce((sum, i) => sum + i.amount_cents, 0)
  const payLink = inv.payment_link || settings.payment_link
  const status = invoiceDisplayStatus(inv)

  const setStatus = async (next: InvoiceStatus, extra: Partial<Invoice> = {}) => {
    const { error } = await supabase.from('invoices').update({ status: next, ...extra }).eq('id', inv.id)
    if (error) return setActionError(error.message)
    reload()
  }
  const remove = async () => {
    if (!confirm(`Delete draft invoice #${inv.number}?`)) return
    const { error } = await supabase.from('invoices').delete().eq('id', inv.id)
    if (error) return setActionError(error.message)
    navigate('/invoices')
  }

  const recipient = s.guardian_email || s.email || ''
  const appLink = `${window.location.origin}/invoices/${inv.id}`
  const mailto = `mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(
    `${settings.school_name} invoice #${inv.number}`)}&body=${encodeURIComponent(
    `Hi ${s.guardian_name || s.first_name},\n\nHere is invoice #${inv.number} for ${studentName(s)}.\n\n` +
    items.map((i) => `  ${i.description}: ${money(i.amount_cents)}`).join('\n') +
    `\n\nTotal due: ${money(total)}${inv.due_date ? ` by ${date(inv.due_date)}` : ''}\n\n` +
    (payLink ? `Pay online: ${payLink}\n` : '') +
    (s.email ? `View in the student portal: ${appLink}\n` : '') +
    `\nThank you!\n${settings.school_name}`)}`

  return (
    <div>
      <PageHeader
        title={`Invoice #${inv.number}`}
        subtitle={<Badge value={status} />}
        actions={<>
          <button className="btn-secondary" onClick={() => window.print()}>Print / PDF</button>
          {isAdmin && inv.status === 'draft' && <>
            <button className="btn-secondary" onClick={() => setEditing(true)}>Edit</button>
            <button className="btn-danger" onClick={remove}>Delete</button>
            <button className="btn-primary" onClick={() => setStatus('sent')}>Mark as sent</button>
          </>}
          {isAdmin && inv.status === 'sent' && <>
            <a className="btn-secondary" href={mailto}>Email family</a>
            <button className="btn-secondary" onClick={() => setEditing(true)}>Edit</button>
            <button className="btn-danger" onClick={() => confirm('Void this invoice?') && setStatus('void')}>Void</button>
            <button className="btn-primary" onClick={() => setPaying(true)}>Mark paid</button>
          </>}
          {isAdmin && (inv.status === 'paid' || inv.status === 'void') && (
            <button className="btn-secondary" onClick={() => setStatus('sent', { paid_at: null, payment_note: null })}>Reopen</button>
          )}
        </>}
      />
      <ErrorBox error={actionError} />

      <div className="card mx-auto max-w-3xl p-8 print:border-0 print:shadow-none">
        <div className="flex flex-wrap justify-between gap-4">
          <div>
            <div className="text-xl font-bold text-indigo-800">{settings.school_name}</div>
            <div className="mt-1 text-sm text-stone-500">Invoice #{inv.number}</div>
          </div>
          <div className="text-right text-sm">
            <div><span className="text-stone-500">Issued:</span> {date(inv.issue_date)}</div>
            <div><span className="text-stone-500">Due:</span> {date(inv.due_date)}</div>
            {inv.status === 'paid' && <div className="mt-1 font-semibold text-emerald-700">PAID {date(inv.paid_at)}</div>}
            {inv.status === 'void' && <div className="mt-1 font-semibold text-stone-400">VOID</div>}
          </div>
        </div>

        <div className="mt-6 text-sm">
          <div className="label">Bill to</div>
          <div className="font-medium">{s.guardian_name ? `${s.guardian_name} (for ${studentName(s)})` : studentName(s)}</div>
          {s.address && <div className="whitespace-pre-wrap text-stone-600">{s.address}</div>}
          {recipient && <div className="text-stone-600">{recipient}</div>}
        </div>

        <table className="table mt-6">
          <thead><tr><th>Description</th><th className="text-right">Amount</th></tr></thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id}><td>{i.description}</td><td className="text-right">{money(i.amount_cents)}</td></tr>
            ))}
            <tr><td className="text-right font-semibold">Total</td><td className="text-right text-lg font-bold">{money(total)}</td></tr>
          </tbody>
        </table>

        {inv.notes && <p className="mt-4 whitespace-pre-wrap text-sm text-stone-600">{inv.notes}</p>}

        {inv.status === 'sent' && (
          <div className="mt-6 rounded-md bg-indigo-50 p-4 text-sm">
            <p>{settings.payment_instructions}</p>
            {payLink ? (
              <>
                <a href={payLink} target="_blank" rel="noreferrer" className="btn-primary no-print mt-3">Pay {money(total)} online</a>
                <p className="mt-2 hidden break-all print:block">{payLink}</p>
              </>
            ) : isAdmin && <p className="mt-2 text-amber-700">No payment link set. Add your Zeffy link in Settings.</p>}
          </div>
        )}
        {inv.status === 'paid' && inv.payment_note && isAdmin && (
          <p className="no-print mt-4 text-sm text-stone-500">Payment note: {inv.payment_note}</p>
        )}
        {settings.invoice_footer && <p className="mt-8 whitespace-pre-wrap text-center text-xs text-stone-500">{settings.invoice_footer}</p>}
      </div>

      {paying && <MarkPaid onClose={() => setPaying(false)}
        onSave={async (paid_at, payment_note) => { setPaying(false); await setStatus('paid', { paid_at, payment_note }) }} />}
      {editing && <EditInvoice invoice={inv} items={items} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); reload() }} />}
    </div>
  )
}

function MarkPaid({ onClose, onSave }: { onClose: () => void; onSave: (paidAt: string, note: string | null) => void }) {
  const [paidAt, setPaidAt] = useState(today())
  const [note, setNote] = useState('Zeffy')
  return (
    <Modal title="Mark invoice paid" onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); onSave(paidAt, note || null) }}>
        <Field label="Date paid"><input className="input" type="date" value={paidAt} onChange={(e) => setPaidAt(e.target.value)} /></Field>
        <Field label="How was it paid?"><input className="input" placeholder="Zeffy, check #1234, cash…" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary">Mark paid</button>
        </div>
      </form>
    </Modal>
  )
}

function EditInvoice({ invoice, items, onClose, onSaved }: { invoice: Invoice; items: InvoiceItem[]; onClose: () => void; onSaved: () => void }) {
  const [issue, setIssue] = useState(invoice.issue_date)
  const [due, setDue] = useState(invoice.due_date ?? '')
  const [notes, setNotes] = useState(invoice.notes ?? '')
  const [link, setLink] = useState(invoice.payment_link ?? '')
  const [lines, setLines] = useState(items.map((i) => ({ description: i.description, amount: fromCents(i.amount_cents), class_id: i.class_id })))
  const [error, setError] = useState<string | null>(null)

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (lines.some((l) => !l.description.trim() || toCents(l.amount) === null)) return setError('Every line needs a description and amount.')
    const { error } = await supabase.from('invoices').update({
      issue_date: issue, due_date: due || null, notes: notes || null, payment_link: link || null,
    }).eq('id', invoice.id)
    if (error) return setError(error.message)
    const del = await supabase.from('invoice_items').delete().eq('invoice_id', invoice.id)
    if (del.error) return setError(del.error.message)
    if (lines.length) {
      const ins = await supabase.from('invoice_items').insert(lines.map((l, i) => ({
        invoice_id: invoice.id, description: l.description.trim(), amount_cents: toCents(l.amount)!, class_id: l.class_id, position: i,
      })))
      if (ins.error) return setError(ins.error.message)
    }
    onSaved()
  }

  return (
    <Modal title={`Edit invoice #${invoice.number}`} onClose={onClose} wide>
      <ErrorBox error={error} />
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Issue date"><input className="input" type="date" value={issue} onChange={(e) => setIssue(e.target.value)} /></Field>
          <Field label="Due date"><input className="input" type="date" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
        </div>
        <div>
          <div className="label">Line items</div>
          <div className="space-y-2">
            {lines.map((l, i) => (
              <div key={i} className="flex gap-2">
                <input className="input" value={l.description} onChange={(e) => setLines(lines.map((x, j) => j === i ? { ...x, description: e.target.value } : x))} />
                <input className="input w-32" inputMode="decimal" value={l.amount} onChange={(e) => setLines(lines.map((x, j) => j === i ? { ...x, amount: e.target.value } : x))} />
                <button type="button" className="btn-secondary" onClick={() => setLines(lines.filter((_, j) => j !== i))}>×</button>
              </div>
            ))}
          </div>
          <button type="button" className="btn-secondary mt-2" onClick={() => setLines([...lines, { description: '', amount: '', class_id: null }])}>+ Add line</button>
        </div>
        <Field label="Notes"><textarea className="input" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
        <Field label="Payment link for this invoice (optional, overrides the default)">
          <input className="input" type="url" placeholder="https://www.zeffy.com/…" value={link} onChange={(e) => setLink(e.target.value)} />
        </Field>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary">Save</button>
        </div>
      </form>
    </Modal>
  )
}
