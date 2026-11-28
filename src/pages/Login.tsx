import { useState, type FormEvent } from 'react'
import { googleEnabled, supabase } from '../lib/supabase'
import { ErrorBox } from '../components/ui'

export default function Login() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [code, setCode] = useState('')

  const verifyCode = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' })
    setBusy(false)
    if (error) setError('That code didn\'t work. It may have expired, so request a new one.')
    // On success, the auth listener picks up the new session and the app loads.
  }

  const sendLink = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin },
    })
    setBusy(false)
    if (error) setError(error.message)
    else setSent(true)
  }

  const google = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (error) setError(error.message)
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-sm p-6">
        <h1 className="text-xl font-bold text-indigo-800">WorshipArts School</h1>
        <p className="mb-6 mt-1 text-sm text-stone-500">Students, teachers and interns sign in here.</p>
        <ErrorBox error={error} />
        {sent ? (
          <div className="space-y-4">
            <div className="rounded-md bg-emerald-50 p-4 text-sm text-emerald-800">
              We emailed <strong>{email}</strong>. Tap the link in the email, or type the code from it below.
            </div>
            <form onSubmit={verifyCode} className="space-y-3">
              <input className="input py-2 text-center text-lg tracking-[0.4em]" inputMode="numeric" autoComplete="one-time-code"
                placeholder="123456" maxLength={10} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
              <button className="btn-primary w-full py-2" disabled={busy || code.length < 6}>{busy ? 'Checking…' : 'Sign in with code'}</button>
            </form>
            <button className="w-full text-xs text-stone-500 hover:text-indigo-700" onClick={() => { setSent(false); setCode('') }}>
              Use a different email
            </button>
          </div>
        ) : (
          <>
            {googleEnabled && (
              <>
                <button className="btn-secondary w-full py-2" onClick={google}>Continue with Google</button>
                <div className="my-4 text-center text-xs text-stone-400">or</div>
              </>
            )}
            <form onSubmit={sendLink} className="space-y-3">
              <input className="input py-2" type="email" required placeholder="you@example.com"
                value={email} onChange={(e) => setEmail(e.target.value)} />
              <button className="btn-primary w-full py-2" disabled={busy}>
                {busy ? 'Sending…' : 'Email me a sign-in link'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
