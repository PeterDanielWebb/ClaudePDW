import { useEffect, useState } from 'react'

// Chrome/Edge/Android fire this event when the app can be installed.
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const DISMISS_KEY = 'install-prompt-dismissed'

const readDismissed = () => {
  try { return localStorage.getItem(DISMISS_KEY) === '1' } catch { return false }
}

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true

const isIOS = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) // iPadOS reports as Mac

/** A small, dismissible banner explaining how to add the app to the home screen. */
export default function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null)
  const [dismissed, setDismissed] = useState(readDismissed)
  const [installed, setInstalled] = useState(isStandalone)

  useEffect(() => {
    const onPrompt = (e: Event) => { e.preventDefault(); setDeferred(e as BeforeInstallPromptEvent) }
    const onInstalled = () => setInstalled(true)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const dismiss = () => {
    setDismissed(true)
    try { localStorage.setItem(DISMISS_KEY, '1') } catch { /* private mode: just hide for now */ }
  }

  if (installed || dismissed) return null
  const ios = isIOS()
  if (!ios && !deferred) return null // browser can't install, or already offered

  const install = async () => {
    if (!deferred) return
    await deferred.prompt()
    const { outcome } = await deferred.userChoice
    setDeferred(null)
    if (outcome === 'accepted') setInstalled(true)
  }

  return (
    <div className="no-print mb-6 flex items-start gap-3 rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-sm">
      <img src="/icons/icon-192.png" alt="" className="h-10 w-10 shrink-0 rounded-lg" />
      <div className="flex-1">
        <div className="font-semibold text-indigo-900">Add this app to your home screen</div>
        {ios ? (
          <p className="mt-0.5 text-indigo-900/80">
            In Safari, tap the <strong>Share</strong> button{' '}
            <svg aria-label="Share" className="inline h-4 w-4 align-text-bottom" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
            </svg>{' '}
            then <strong>Add to Home Screen</strong>.
          </p>
        ) : (
          <p className="mt-0.5 text-indigo-900/80">Open it like any other app, full screen.</p>
        )}
        {!ios && <button className="btn-primary mt-2" onClick={install}>Install app</button>}
      </div>
      <button className="text-xl leading-none text-indigo-400 hover:text-indigo-700" onClick={dismiss} aria-label="Dismiss">×</button>
    </div>
  )
}
