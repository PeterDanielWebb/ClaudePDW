import { useAuth } from '../lib/auth'

export default function Pending() {
  const { profile, signOut, refreshProfile } = useAuth()
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-md p-6 text-sm">
        <h1 className="mb-2 text-xl font-bold">Waiting for approval</h1>
        <p className="text-stone-600">
          You're signed in as <strong>{profile?.email}</strong>, but an administrator hasn't given this
          account access yet. Students: make sure the school has this email on your registration.
        </p>
        <div className="mt-6 flex gap-2">
          <button className="btn-primary" onClick={refreshProfile}>Check again</button>
          <button className="btn-secondary" onClick={signOut}>Sign out</button>
        </div>
      </div>
    </div>
  )
}
