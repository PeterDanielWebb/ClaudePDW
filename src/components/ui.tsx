import { useEffect, type ReactNode } from 'react'

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-stone-500">{subtitle}</p>}
      </div>
      {actions && <div className="no-print flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 sm:p-10" onMouseDown={onClose}>
      <div className={`w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} rounded-lg bg-white shadow-xl`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3">
          <h2 className="font-semibold">{title}</h2>
          <button className="text-2xl leading-none text-stone-400 hover:text-stone-700" onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}

export function Field({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {children}
    </label>
  )
}

export function ErrorBox({ error }: { error: string | null | undefined }) {
  if (!error) return null
  return <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
}

export function Loading() {
  return <div className="py-10 text-center text-sm text-stone-400">Loading…</div>
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-lg border border-dashed border-stone-300 py-10 text-center text-sm text-stone-500">{children}</div>
}

const badgeColors: Record<string, string> = {
  draft: 'bg-stone-100 text-stone-600',
  sent: 'bg-amber-100 text-amber-800',
  overdue: 'bg-red-100 text-red-700',
  paid: 'bg-emerald-100 text-emerald-800',
  void: 'bg-stone-100 text-stone-400 line-through',
  enrolled: 'bg-emerald-100 text-emerald-800',
  completed: 'bg-sky-100 text-sky-800',
  withdrawn: 'bg-stone-100 text-stone-500',
  todo: 'bg-stone-100 text-stone-700',
  in_progress: 'bg-amber-100 text-amber-800',
  done: 'bg-emerald-100 text-emerald-800',
  admin: 'bg-indigo-100 text-indigo-800',
  teacher: 'bg-sky-100 text-sky-800',
  intern: 'bg-amber-100 text-amber-800',
  student: 'bg-emerald-100 text-emerald-800',
  pending: 'bg-red-100 text-red-700',
  internal: 'bg-stone-200 text-stone-700',
  students: 'bg-emerald-100 text-emerald-800',
  everyone: 'bg-indigo-100 text-indigo-800',
  inactive: 'bg-stone-100 text-stone-500',
}

export function Badge({ value, label }: { value: string; label?: string }) {
  return <span className={`badge ${badgeColors[value] ?? 'bg-stone-100 text-stone-700'}`}>{label ?? value.replace('_', ' ')}</span>
}

export function StatCard({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="card">
      <div className="text-xs font-semibold uppercase tracking-wide text-stone-500">{label}</div>
      <div className="mt-1 text-2xl font-bold">{value}</div>
      {hint && <div className="mt-1 text-xs text-stone-500">{hint}</div>}
    </div>
  )
}
