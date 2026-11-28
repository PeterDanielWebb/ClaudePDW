import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { must, useData } from '../lib/useData'
import { useAuth } from '../lib/auth'
import type { Profile, Role } from '../lib/types'
import { date } from '../lib/format'
import { Badge, ErrorBox, Loading, PageHeader } from '../components/ui'

const ROLES: Role[] = ['admin', 'teacher', 'intern', 'student', 'pending']

export default function People() {
  const { profile: me } = useAuth()
  const [actionError, setActionError] = useState<string | null>(null)
  const { data, error, loading, reload } = useData(async () =>
    must(await supabase.from('profiles').select('*').order('created_at', { ascending: false })) as Profile[])

  const setRole = async (p: Profile, role: Role) => {
    if (p.id === me?.id && role !== 'admin' && !confirm('Remove your own admin access?')) return
    const { error } = await supabase.from('profiles').update({ role }).eq('id', p.id)
    if (error) return setActionError(error.message)
    reload()
  }

  const pending = (data ?? []).filter((p) => p.role === 'pending')
  const others = (data ?? []).filter((p) => p.role !== 'pending')

  const table = (rows: Profile[]) => (
    <div className="card overflow-x-auto p-0">
      <table className="table">
        <thead><tr><th>Name</th><th>Email</th><th>Joined</th><th>Role</th></tr></thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.id}>
              <td>{p.full_name || '—'}</td>
              <td>{p.email}</td>
              <td>{date(p.created_at)}</td>
              <td>
                <select className="input py-1" value={p.role} onChange={(e) => setRole(p, e.target.value as Role)}>
                  {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )

  return (
    <div>
      <PageHeader title="People" subtitle="Everyone who has signed in. Set each person's role to give them access." />
      <ErrorBox error={error || actionError} />
      <div className="card mb-6 text-sm text-stone-600">
        <strong>How people get access:</strong> anyone can request a sign-in link, but they see nothing until they have a role.
        Students are approved automatically when their email matches a student on the roster. Teachers and interns sign in once, then you set their role here.
      </div>
      {loading && !data ? <Loading /> : <>
        {pending.length > 0 && (
          <section className="mb-8">
            <h2 className="mb-2 flex items-center gap-2 font-semibold">Waiting for approval <Badge value="pending" label={String(pending.length)} /></h2>
            {table(pending)}
          </section>
        )}
        <section>
          <h2 className="mb-2 font-semibold">Everyone else</h2>
          {table(others)}
        </section>
      </>}
    </div>
  )
}
