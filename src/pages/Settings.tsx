import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { downloadAllDataZip } from '../lib/exportZip'
import type { Settings } from '../lib/types'
import { ErrorBox, Field, Loading, PageHeader } from '../components/ui'

export default function SettingsPage() {
  const [s, setS] = useState<Settings | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)

  const exportZip = async () => {
    setExporting(true)
    setError(null)
    try {
      await downloadAllDataZip()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setExporting(false)
    }
  }

  useEffect(() => {
    supabase.from('settings').select('*').single().then(({ data, error }) => {
      if (error) setError(error.message)
      else setS(data as Settings)
    })
  }, [])

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const { error } = await supabase.from('settings').update({
      school_name: s!.school_name.trim() || 'WorshipArts School',
      payment_link: s!.payment_link || null,
      payment_instructions: s!.payment_instructions || null,
      invoice_footer: s!.invoice_footer || null,
    }).eq('id', true)
    if (error) return setError(error.message)
    setMsg('Saved. Reload the page to see a new school name in the menu.')
  }

  if (!s) return <><ErrorBox error={error} /><Loading /></>
  return (
    <div className="max-w-xl">
      <PageHeader title="Settings" actions={
        <button className="btn-secondary" onClick={exportZip} disabled={exporting}>
          {exporting ? 'Preparing ZIP…' : 'Download all content (ZIP)'}
        </button>
      } />
      <ErrorBox error={error} />
      <form onSubmit={save} className="card space-y-4">
        <Field label="School name"><input className="input" value={s.school_name} onChange={(e) => setS({ ...s, school_name: e.target.value })} /></Field>
        <Field label="Default payment link (your Zeffy form)">
          <input className="input" type="url" placeholder="https://www.zeffy.com/en-US/…" value={s.payment_link ?? ''}
            onChange={(e) => setS({ ...s, payment_link: e.target.value })} />
        </Field>
        <Field label="Payment instructions (shown on unpaid invoices)">
          <textarea className="input" rows={2} value={s.payment_instructions ?? ''} onChange={(e) => setS({ ...s, payment_instructions: e.target.value })} />
        </Field>
        <Field label="Invoice footer">
          <textarea className="input" rows={2} placeholder="Thank you for supporting our ministry!" value={s.invoice_footer ?? ''}
            onChange={(e) => setS({ ...s, invoice_footer: e.target.value })} />
        </Field>
        <div className="flex items-center gap-3">
          <button className="btn-primary">Save settings</button>
          {msg && <span className="text-sm text-emerald-700">{msg}</span>}
        </div>
      </form>
    </div>
  )
}
