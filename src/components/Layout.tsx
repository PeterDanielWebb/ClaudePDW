import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth, useRole } from '../lib/auth'
import type { Role } from '../lib/types'
import InstallPrompt from './InstallPrompt'

interface NavItem { to: string; label: string; roles: Role[] }

const NAV: NavItem[] = [
  { to: '/', label: 'Dashboard', roles: ['admin', 'teacher', 'intern', 'student'] },
  { to: '/students', label: 'Students', roles: ['admin', 'teacher'] },
  { to: '/classes', label: 'Classes', roles: ['admin', 'teacher', 'intern', 'student'] },
  { to: '/invoices', label: 'Invoices', roles: ['admin', 'student'] },
  { to: '/tasks', label: 'Tasks', roles: ['admin', 'teacher', 'intern'] },
  { to: '/calendar', label: 'Calendar', roles: ['admin', 'teacher', 'intern', 'student'] },
  { to: '/people', label: 'People', roles: ['admin'] },
  { to: '/settings', label: 'Settings', roles: ['admin'] },
]

export default function Layout({ schoolName }: { schoolName: string }) {
  const { profile, signOut } = useAuth()
  const { role } = useRole()
  const [open, setOpen] = useState(false)
  const items = NAV.filter((n) => n.roles.includes(role)).map((n) =>
    n.to === '/classes' && role === 'student' ? { ...n, label: 'My Classes' } :
    n.to === '/invoices' && role === 'student' ? { ...n, label: 'My Invoices' } :
    n.to === '/tasks' && role === 'intern' ? { ...n, label: 'My To-Do' } : n,
  )

  const link = ({ isActive }: { isActive: boolean }) =>
    `block rounded-md px-3 py-2 text-sm font-medium ${isActive ? 'bg-indigo-700 text-white' : 'text-stone-700 hover:bg-stone-200'}`

  return (
    <div className="min-h-screen md:flex">
      <aside className="no-print border-b border-stone-200 bg-stone-100 md:sticky md:top-0 md:h-screen md:w-56 md:shrink-0 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between px-4 py-4">
          <div className="font-bold leading-tight text-indigo-800">{schoolName}</div>
          <button className="btn-secondary md:hidden" onClick={() => setOpen(!open)}>Menu</button>
        </div>
        <nav className={`${open ? 'block' : 'hidden'} space-y-1 px-3 pb-4 md:block`} onClick={() => setOpen(false)}>
          {items.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'} className={link}>{n.label}</NavLink>
          ))}
          <div className="mt-6 border-t border-stone-200 px-3 pt-4 text-xs text-stone-500">
            <div className="truncate font-medium text-stone-700">{profile?.full_name || profile?.email}</div>
            <div className="capitalize">{role}</div>
            <NavLink to="/account" className="mt-2 block hover:text-indigo-700">My account</NavLink>
            <button className="mt-1 hover:text-indigo-700" onClick={signOut}>Sign out</button>
          </div>
        </nav>
      </aside>
      <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-8">
        <InstallPrompt />
        <Outlet />
      </main>
    </div>
  )
}
