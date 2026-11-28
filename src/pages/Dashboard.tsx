import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { must, useData } from '../lib/useData'
import { useAuth, useRole } from '../lib/auth'
import type { ClassRow, EventRow, Task } from '../lib/types'
import { date, dateTime, money, today } from '../lib/format'
import { ErrorBox, Loading, PageHeader, StatCard } from '../components/ui'
import { invoiceDisplayStatus, invoiceTotal, type InvoiceWithItems } from './Invoices'

export default function Dashboard() {
  const { profile } = useAuth()
  const { isAdmin, isStaff, isStudent, isTeam, isTeacher } = useRole()

  const { data, error, loading } = useData(async () => {
    const now = new Date().toISOString()
    const events = must(await supabase.from('events').select('*').gte('starts_at', now).order('starts_at').limit(6)) as EventRow[]
    const tasks = isTeam
      ? must(await supabase.from('tasks').select('*').eq('assigned_to', profile!.id).neq('status', 'done').order('due_date', { nullsFirst: false })) as Task[]
      : []
    const invoices = (isAdmin || isStudent)
      ? must(await supabase.from('invoices').select('*, invoice_items(amount_cents)').eq('status', 'sent')) as InvoiceWithItems[]
      : []
    const counts = isAdmin ? {
      students: (await supabase.from('students').select('id', { count: 'exact', head: true }).eq('active', true)).count ?? 0,
      classes: (await supabase.from('classes').select('id', { count: 'exact', head: true }).eq('active', true)).count ?? 0,
      pending: (await supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'pending')).count ?? 0,
      openTasks: (await supabase.from('tasks').select('id', { count: 'exact', head: true }).neq('status', 'done')).count ?? 0,
    } : null
    let myClasses: ClassRow[] = []
    if (isTeacher) myClasses = must(await supabase.from('classes').select('*').eq('teacher_id', profile!.id).eq('active', true)) as ClassRow[]
    if (isStudent) {
      const rows = must(await supabase.from('enrollments').select('classes(*)').eq('status', 'enrolled')) as unknown as { classes: ClassRow }[]
      myClasses = rows.map((r) => r.classes)
    }
    return { events, tasks, invoices, counts, myClasses }
  }, [profile?.id])

  if (loading && !data) return <Loading />
  if (!data) return <ErrorBox error={error} />
  const { events, tasks, invoices, counts, myClasses } = data
  const outstanding = invoices.reduce((s, i) => s + invoiceTotal(i), 0)
  const overdue = invoices.filter((i) => invoiceDisplayStatus(i) === 'overdue')
  const firstName = (profile?.full_name || '').split(' ')[0]

  return (
    <div>
      <PageHeader title={`Welcome${firstName ? `, ${firstName}` : ''}`} subtitle={new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} />
      <ErrorBox error={error} />

      {counts && (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Active students" value={counts.students} hint={<Link className="text-indigo-700" to="/students">View roster</Link>} />
          <StatCard label="Active classes" value={counts.classes} hint={<Link className="text-indigo-700" to="/classes">View classes</Link>} />
          <StatCard label="Outstanding tuition" value={money(outstanding)} hint={overdue.length ? <span className="text-red-600">{overdue.length} overdue</span> : 'Nothing overdue'} />
          <StatCard label="Open tasks" value={counts.openTasks} hint={counts.pending ? <Link className="text-red-600" to="/people">{counts.pending} account(s) awaiting approval</Link> : undefined} />
        </div>
      )}
      {isStudent && (
        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <StatCard label="Balance due" value={money(outstanding)} hint={<Link className="text-indigo-700" to="/invoices">View invoices</Link>} />
          <StatCard label="Classes" value={myClasses.length} hint={<Link className="text-indigo-700" to="/classes">View my classes</Link>} />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Coming up</h2>
            <Link className="text-sm text-indigo-700" to="/calendar">Calendar →</Link>
          </div>
          {events.length === 0 ? <p className="text-sm text-stone-500">No upcoming events.</p> : (
            <ul className="space-y-2 text-sm">
              {events.map((e) => (
                <li key={e.id} className="flex gap-3">
                  <span className="w-40 shrink-0 text-stone-500">{dateTime(e.starts_at, e.all_day)}</span>
                  <span className="font-medium">{e.title}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {isTeam && (
          <section className="card">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">My to-do</h2>
              <Link className="text-sm text-indigo-700" to="/tasks">{isStaff ? 'All tasks →' : 'Open →'}</Link>
            </div>
            {tasks.length === 0 ? <p className="text-sm text-stone-500">Nothing assigned to you. 🎉</p> : (
              <ul className="space-y-2 text-sm">
                {tasks.slice(0, 8).map((t) => (
                  <li key={t.id} className="flex justify-between gap-3">
                    <span>{t.title}</span>
                    {t.due_date && <span className={t.due_date < today() ? 'font-semibold text-red-600' : 'text-stone-500'}>{date(t.due_date)}</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {(isTeacher || isStudent) && (
          <section className="card">
            <h2 className="mb-3 font-semibold">{isTeacher ? 'Classes you teach' : 'My classes'}</h2>
            {myClasses.length === 0 ? <p className="text-sm text-stone-500">None right now.</p> : (
              <ul className="space-y-2 text-sm">
                {myClasses.map((c) => (
                  <li key={c.id} className="flex justify-between gap-3">
                    <Link className="font-medium text-indigo-700 hover:underline" to={`/classes/${c.id}`}>{c.name}</Link>
                    <span className="text-stone-500">{c.schedule}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </div>
  )
}
