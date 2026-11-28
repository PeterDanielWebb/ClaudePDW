import { useMemo, useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { must, useData } from '../lib/useData'
import { useRole } from '../lib/auth'
import type { Audience, ClassRow, EventRow } from '../lib/types'
import { dateTime, time } from '../lib/format'
import { Badge, ErrorBox, Field, Loading, Modal, PageHeader } from '../components/ui'

const AUDIENCE_LABEL: Record<Audience, string> = { internal: 'Staff only', students: 'Students', everyone: 'Everyone' }
const pad = (n: number) => String(n).padStart(2, '0')
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export default function Calendar() {
  const { isStaff, isTeam } = useRole()
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const [view, setView] = useState<'month' | 'list'>('month')
  const [audienceFilter, setAudienceFilter] = useState<'all' | Audience>('all')
  const [editing, setEditing] = useState<EventRow | { date: string } | null>(null)
  const [viewing, setViewing] = useState<EventRow | null>(null)

  const gridStart = new Date(month.getFullYear(), month.getMonth(), 1 - month.getDay())
  const gridEnd = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + 42)

  const { data, error, loading, reload } = useData(async () => {
    const from = view === 'month' ? gridStart : new Date(new Date().setHours(0, 0, 0, 0))
    const to = view === 'month' ? gridEnd : new Date(from.getFullYear(), from.getMonth() + 3, from.getDate())
    const events = must(await supabase.from('events').select('*')
      .gte('starts_at', from.toISOString()).lt('starts_at', to.toISOString()).order('starts_at')) as EventRow[]
    const classes = must(await supabase.from('classes').select('id, name').eq('active', true).order('name')) as Pick<ClassRow, 'id' | 'name'>[]
    return { events, classes }
  }, [month.getTime(), view])

  const events = useMemo(() => (data?.events ?? []).filter((e) => audienceFilter === 'all' || e.audience === audienceFilter), [data, audienceFilter])
  const byDay = useMemo(() => {
    const m = new Map<string, EventRow[]>()
    events.forEach((e) => { const k = ymd(new Date(e.starts_at)); m.set(k, [...(m.get(k) ?? []), e]) })
    return m
  }, [events])
  const classById = new Map((data?.classes ?? []).map((c) => [c.id, c.name]))

  const days = Array.from({ length: 42 }, (_, i) => new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i))
  const todayKey = ymd(new Date())
  const shift = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1))
  const chip = (e: EventRow) => e.audience === 'internal' ? 'bg-stone-200 text-stone-800' : e.audience === 'students' ? 'bg-emerald-100 text-emerald-900' : 'bg-indigo-100 text-indigo-900'

  return (
    <div>
      <PageHeader
        title="Calendar"
        subtitle={isTeam ? 'Staff-only events are hidden from students.' : 'School events and your class dates.'}
        actions={isStaff && <button className="btn-primary" onClick={() => setEditing({ date: todayKey })}>+ New event</button>}
      />
      <ErrorBox error={error} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button className={view === 'month' ? 'btn-primary' : 'btn-secondary'} onClick={() => setView('month')}>Month</button>
        <button className={view === 'list' ? 'btn-primary' : 'btn-secondary'} onClick={() => setView('list')}>Upcoming</button>
        {view === 'month' && <>
          <button className="btn-secondary ml-2" onClick={() => shift(-1)}>‹</button>
          <div className="min-w-36 text-center font-semibold">{month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</div>
          <button className="btn-secondary" onClick={() => shift(1)}>›</button>
          <button className="btn-secondary" onClick={() => { const d = new Date(); setMonth(new Date(d.getFullYear(), d.getMonth(), 1)) }}>Today</button>
        </>}
        {isTeam && (
          <select className="input ml-auto max-w-44" value={audienceFilter} onChange={(e) => setAudienceFilter(e.target.value as typeof audienceFilter)}>
            <option value="all">All events</option>
            <option value="internal">Staff only</option>
            <option value="students">Students</option>
            <option value="everyone">Everyone</option>
          </select>
        )}
      </div>

      {loading && !data ? <Loading /> : view === 'month' ? (
        <div className="overflow-x-auto">
          <div className="grid min-w-[700px] grid-cols-7 overflow-hidden rounded-lg border border-stone-200 bg-stone-200 gap-px">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="bg-stone-50 px-2 py-1 text-xs font-semibold text-stone-500">{d}</div>
            ))}
            {days.map((d) => {
              const key = ymd(d)
              const inMonth = d.getMonth() === month.getMonth()
              return (
                <div key={key} className={`min-h-24 bg-white p-1 ${inMonth ? '' : 'bg-stone-50 text-stone-400'} ${isStaff ? 'cursor-pointer hover:bg-indigo-50/40' : ''}`}
                  onClick={() => isStaff && setEditing({ date: key })}>
                  <div className={`mb-1 text-right text-xs ${key === todayKey ? 'font-bold text-indigo-700' : ''}`}>{d.getDate()}</div>
                  <div className="space-y-0.5">
                    {(byDay.get(key) ?? []).map((e) => (
                      <button key={e.id} className={`block w-full truncate rounded px-1 text-left text-xs ${chip(e)}`}
                        onClick={(ev) => { ev.stopPropagation(); setViewing(e) }}>
                        {!e.all_day && <span className="font-medium">{time(e.starts_at)} </span>}{e.title}
                      </button>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="card divide-y divide-stone-100 p-0">
          {events.length === 0 && <div className="p-6 text-center text-sm text-stone-500">No upcoming events in the next 3 months.</div>}
          {events.map((e) => (
            <button key={e.id} className="flex w-full flex-wrap items-center gap-3 px-4 py-3 text-left hover:bg-stone-50" onClick={() => setViewing(e)}>
              <div className="w-44 text-sm text-stone-500">{dateTime(e.starts_at, e.all_day)}</div>
              <div className="flex-1 font-medium">{e.title}</div>
              {e.class_id && <span className="text-xs text-stone-500">{classById.get(e.class_id)}</span>}
              {isTeam && <Badge value={e.audience} label={AUDIENCE_LABEL[e.audience]} />}
            </button>
          ))}
        </div>
      )}

      {viewing && (
        <Modal title={viewing.title} onClose={() => setViewing(null)}>
          <div className="space-y-2 text-sm">
            <div>{dateTime(viewing.starts_at, viewing.all_day)}{viewing.ends_at && !viewing.all_day ? ` – ${time(viewing.ends_at)}` : ''}</div>
            {viewing.location && <div><span className="text-stone-500">Where:</span> {viewing.location}</div>}
            {viewing.class_id && <div><span className="text-stone-500">Class:</span> {classById.get(viewing.class_id)}</div>}
            {isTeam && <div><Badge value={viewing.audience} label={AUDIENCE_LABEL[viewing.audience]} /></div>}
            {viewing.description && <p className="whitespace-pre-wrap pt-2">{viewing.description}</p>}
          </div>
          {isStaff && <div className="mt-4 flex justify-end">
            <button className="btn-secondary" onClick={() => { setEditing(viewing); setViewing(null) }}>Edit</button>
          </div>}
        </Modal>
      )}
      {editing && <EventForm initial={editing} classes={data?.classes ?? []}
        onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload() }} />}
    </div>
  )
}

const toLocalInput = (iso: string) => { const d = new Date(iso); return `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}` }

function EventForm({ initial, classes, onClose, onSaved }: {
  initial: EventRow | { date: string }; classes: Pick<ClassRow, 'id' | 'name'>[]; onClose: () => void; onSaved: () => void
}) {
  const existing = 'id' in initial ? initial : undefined
  const [title, setTitle] = useState(existing?.title ?? '')
  const [allDay, setAllDay] = useState(existing?.all_day ?? false)
  const [start, setStart] = useState(existing ? toLocalInput(existing.starts_at) : `${(initial as { date: string }).date}T18:00`)
  const [end, setEnd] = useState(existing?.ends_at ? toLocalInput(existing.ends_at) : '')
  const [location, setLocation] = useState(existing?.location ?? '')
  const [audience, setAudience] = useState<Audience>(existing?.audience ?? 'internal')
  const [classId, setClassId] = useState(existing?.class_id ?? '')
  const [description, setDescription] = useState(existing?.description ?? '')
  const [error, setError] = useState<string | null>(null)

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const startDate = allDay ? new Date(`${start.slice(0, 10)}T00:00`) : new Date(start)
    const endDate = !allDay && end ? new Date(end) : null
    if (endDate && endDate < startDate) return setError('End time is before start time.')
    const payload = {
      title: title.trim(), all_day: allDay, starts_at: startDate.toISOString(), ends_at: endDate?.toISOString() ?? null,
      location: location || null, audience, class_id: classId || null, description: description || null,
    }
    const res = existing ? await supabase.from('events').update(payload).eq('id', existing.id) : await supabase.from('events').insert(payload)
    if (res.error) return setError(res.error.message)
    onSaved()
  }
  const remove = async () => {
    if (!existing || !confirm('Delete this event?')) return
    const { error } = await supabase.from('events').delete().eq('id', existing.id)
    if (error) return setError(error.message)
    onSaved()
  }

  return (
    <Modal title={existing ? 'Edit event' : 'New event'} onClose={onClose}>
      <ErrorBox error={error} />
      <form onSubmit={save} className="space-y-4">
        <Field label="Title *"><input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} /> All day</label>
        <div className="grid gap-4 sm:grid-cols-2">
          {allDay ? (
            <Field label="Date"><input className="input" type="date" required value={start.slice(0, 10)} onChange={(e) => setStart(`${e.target.value}T00:00`)} /></Field>
          ) : <>
            <Field label="Starts"><input className="input" type="datetime-local" required value={start} onChange={(e) => setStart(e.target.value)} /></Field>
            <Field label="Ends"><input className="input" type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} /></Field>
          </>}
        </div>
        <Field label="Location"><input className="input" value={location} onChange={(e) => setLocation(e.target.value)} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Who can see it">
            <select className="input" value={audience} onChange={(e) => setAudience(e.target.value as Audience)}>
              <option value="internal">Staff only (internal)</option>
              <option value="students">Students</option>
              <option value="everyone">Everyone</option>
            </select>
          </Field>
          <Field label="Class (optional)">
            <select className="input" value={classId} onChange={(e) => setClassId(e.target.value)}>
              <option value="">— None —</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
        </div>
        {classId && audience !== 'internal' && <p className="text-xs text-stone-500">Only students enrolled in this class will see it.</p>}
        <Field label="Details"><textarea className="input" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
        <div className="flex justify-between gap-2">
          {existing ? <button type="button" className="btn-danger" onClick={remove}>Delete</button> : <span />}
          <div className="flex gap-2">
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button className="btn-primary">Save</button>
          </div>
        </div>
      </form>
    </Modal>
  )
}
