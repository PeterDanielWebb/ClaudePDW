export const money = (cents: number) =>
  (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' })

/** Parse "150", "150.50", "$1,200" into cents. Returns null if invalid. */
export const toCents = (value: string): number | null => {
  const n = Number(value.replace(/[$,\s]/g, ''))
  return Number.isFinite(n) ? Math.round(n * 100) : null
}

export const fromCents = (cents: number) => (cents / 100).toFixed(2)

/** Format a YYYY-MM-DD date without timezone shifting. */
export const date = (d: string | null | undefined) => {
  if (!d) return '—'
  const [y, m, day] = d.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, day).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export const dateTime = (iso: string, allDay = false) => {
  const d = new Date(iso)
  return allDay
    ? d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
    : d.toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

export const time = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

export const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const addDays = (ymd: string, days: number) => {
  const [y, m, d] = ymd.split('-').map(Number)
  const dt = new Date(y, m - 1, d + days)
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
}

export const studentName = (s: { first_name: string; last_name: string } | null | undefined) =>
  s ? `${s.first_name} ${s.last_name}` : '—'

export const personName = (p: { full_name: string; email: string } | null | undefined) =>
  p ? p.full_name || p.email : '—'
