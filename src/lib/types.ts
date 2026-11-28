export type Role = 'admin' | 'teacher' | 'intern' | 'student' | 'pending'

export interface Profile {
  id: string
  email: string
  full_name: string
  phone: string | null
  role: Role
  created_at: string
}

export interface Student {
  id: string
  profile_id: string | null
  first_name: string
  last_name: string
  email: string | null
  phone: string | null
  birthdate: string | null
  guardian_name: string | null
  guardian_email: string | null
  guardian_phone: string | null
  address: string | null
  notes: string | null
  active: boolean
  created_at: string
}

export interface ClassRow {
  id: string
  name: string
  description: string | null
  teacher_id: string | null
  term: string | null
  schedule: string | null
  location: string | null
  start_date: string | null
  end_date: string | null
  tuition_cents: number
  capacity: number | null
  active: boolean
}

export type EnrollmentStatus = 'enrolled' | 'completed' | 'withdrawn'
export interface Enrollment {
  id: string
  class_id: string
  student_id: string
  status: EnrollmentStatus
  enrolled_at: string
}

export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'void'
export interface Invoice {
  id: string
  number: number
  student_id: string
  issue_date: string
  due_date: string | null
  status: InvoiceStatus
  payment_link: string | null
  notes: string | null
  paid_at: string | null
  payment_note: string | null
}

export interface InvoiceItem {
  id: string
  invoice_id: string
  description: string
  amount_cents: number
  class_id: string | null
  position: number
}

export interface Settings {
  school_name: string
  payment_link: string | null
  payment_instructions: string | null
  invoice_footer: string | null
}

export type TaskStatus = 'todo' | 'in_progress' | 'done'
export interface Task {
  id: string
  title: string
  description: string | null
  assigned_to: string | null
  created_by: string | null
  due_date: string | null
  status: TaskStatus
  created_at: string
  completed_at: string | null
}

export type Audience = 'internal' | 'students' | 'everyone'
export interface EventRow {
  id: string
  title: string
  description: string | null
  location: string | null
  starts_at: string
  ends_at: string | null
  all_day: boolean
  audience: Audience
  class_id: string | null
}
