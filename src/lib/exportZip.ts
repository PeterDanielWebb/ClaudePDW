import { strToU8, zipSync } from 'fflate'
import { supabase } from './supabase'

const TABLES = [
  'profiles',
  'students',
  'classes',
  'enrollments',
  'settings',
  'invoices',
  'invoice_items',
  'tasks',
  'events',
] as const

/** Fetch every table's rows and download them as one ZIP of JSON files. */
export async function downloadAllDataZip() {
  const files: Record<string, Uint8Array> = {}

  for (const table of TABLES) {
    const { data, error } = await supabase.from(table).select('*')
    if (error) throw new Error(`${table}: ${error.message}`)
    files[`${table}.json`] = strToU8(JSON.stringify(data, null, 2))
  }

  const zipped = zipSync(files, { level: 6 })
  const blob = new Blob([zipped], { type: 'application/zip' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `worshiparts-backup-${new Date().toISOString().slice(0, 10)}.zip`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
