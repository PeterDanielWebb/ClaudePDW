import { useEffect, useState, type ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth, useRole } from './lib/auth'
import { isConfigured, supabase } from './lib/supabase'
import type { Role } from './lib/types'
import Layout from './components/Layout'
import { Loading } from './components/ui'
import Login from './pages/Login'
import Pending from './pages/Pending'
import Dashboard from './pages/Dashboard'
import Students from './pages/Students'
import StudentDetail from './pages/StudentDetail'
import Classes from './pages/Classes'
import ClassDetail from './pages/ClassDetail'
import Invoices from './pages/Invoices'
import InvoiceDetail from './pages/InvoiceDetail'
import Tasks from './pages/Tasks'
import Calendar from './pages/Calendar'
import People from './pages/People'
import SettingsPage from './pages/Settings'
import Account from './pages/Account'

function Allow({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { role } = useRole()
  return roles.includes(role) ? <>{children}</> : <Navigate to="/" replace />
}

export default function App() {
  const { session, profile, loading } = useAuth()
  const [schoolName, setSchoolName] = useState('WorshipArts School')

  useEffect(() => {
    if (!profile || profile.role === 'pending') return
    supabase.from('settings').select('school_name').single().then(({ data }) => {
      if (data?.school_name) {
        setSchoolName(data.school_name)
        document.title = data.school_name
      }
    })
  }, [profile])

  if (!isConfigured) {
    return (
      <div className="mx-auto max-w-lg p-10 text-sm">
        <h1 className="mb-2 text-xl font-bold">Almost there</h1>
        <p>The app isn't connected to a database yet. Set <code>VITE_SUPABASE_URL</code> and{' '}
          <code>VITE_SUPABASE_ANON_KEY</code> (see <code>SETUP.md</code>).</p>
      </div>
    )
  }
  if (loading || (session && !profile)) return <Loading />
  if (!session) return <Login />
  if (profile!.role === 'pending') return <Pending />

  const all: Role[] = ['admin', 'teacher', 'intern', 'student']
  return (
    <Routes>
      <Route element={<Layout schoolName={schoolName} />}>
        <Route index element={<Dashboard />} />
        <Route path="students" element={<Allow roles={['admin', 'teacher']}><Students /></Allow>} />
        <Route path="students/:id" element={<Allow roles={['admin', 'teacher']}><StudentDetail /></Allow>} />
        <Route path="classes" element={<Allow roles={all}><Classes /></Allow>} />
        <Route path="classes/:id" element={<Allow roles={all}><ClassDetail /></Allow>} />
        <Route path="invoices" element={<Allow roles={['admin', 'student']}><Invoices /></Allow>} />
        <Route path="invoices/:id" element={<Allow roles={['admin', 'student']}><InvoiceDetail /></Allow>} />
        <Route path="tasks" element={<Allow roles={['admin', 'teacher', 'intern']}><Tasks /></Allow>} />
        <Route path="calendar" element={<Allow roles={all}><Calendar /></Allow>} />
        <Route path="people" element={<Allow roles={['admin']}><People /></Allow>} />
        <Route path="settings" element={<Allow roles={['admin']}><SettingsPage /></Allow>} />
        <Route path="account" element={<Account />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
