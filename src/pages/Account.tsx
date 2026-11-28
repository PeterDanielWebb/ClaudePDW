import { useState, type FormEvent } from 'react'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { ErrorBox, Field, PageHeader } from '../components/ui'

export default function Account() {
  const { profile, refreshProfile } = useAuth()
  const [name, setName] = useState(profile?.full_name ?? '')
  const [phone, setPhone] = useState(profile?.phone ?? '')
  const [msg, setMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const { error } = await supabase.from('profiles').update({ full_name: name, phone: phone || null }).eq('id', profile!.id)
    if (error) return setError(error.message)
    await refreshProfile()
    setMsg('Saved.')
  }

  return (
    <div className="max-w-md">
      <PageHeader title="My account" subtitle={profile?.email} />
      <ErrorBox error={error} />
      <form onSubmit={save} className="card space-y-4">
        <Field label="Full name"><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Phone"><input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
        <div className="flex items-center gap-3">
          <button className="btn-primary">Save</button>
          {msg && <span className="text-sm text-emerald-700">{msg}</span>}
        </div>
      </form>
    </div>
  )
}
