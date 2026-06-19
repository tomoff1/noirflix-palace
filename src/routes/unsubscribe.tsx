import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react'

export const Route = createFileRoute('/unsubscribe')({
  head: () => ({ meta: [{ title: 'Désabonnement — NoirFlix' }] }),
  component: Page,
})

type State = 'loading' | 'valid' | 'invalid' | 'already' | 'confirming' | 'done' | 'error'

function Page() {
  const [state, setState] = useState<State>('loading')
  const [email, setEmail] = useState<string>('')

  const token = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('token') : null

  useEffect(() => {
    if (!token) { setState('invalid'); return }
    fetch(`/email/unsubscribe?token=${encodeURIComponent(token)}`)
      .then(async (r) => {
        const data = await r.json().catch(() => ({}))
        if (!r.ok) { setState('invalid'); return }
        if (data.alreadyUnsubscribed || data.used) { setState('already'); setEmail(data.email || ''); return }
        setEmail(data.email || '')
        setState('valid')
      })
      .catch(() => setState('error'))
  }, [token])

  const confirm = async () => {
    if (!token) return
    setState('confirming')
    try {
      const r = await fetch('/email/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      })
      if (!r.ok) throw new Error()
      setState('done')
    } catch { setState('error') }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-20">
      <div className="glass rounded-3xl p-8 max-w-md w-full text-center">
        {state === 'loading' && <Loader2 className="h-10 w-10 animate-spin mx-auto text-cyan-neon" />}
        {state === 'invalid' && (
          <>
            <XCircle className="h-10 w-10 mx-auto text-red-400 mb-3" />
            <h1 className="text-xl font-bold mb-2">Lien invalide</h1>
            <p className="text-sm text-white/60">Ce lien de désabonnement n'est pas valide ou a expiré.</p>
          </>
        )}
        {state === 'already' && (
          <>
            <CheckCircle2 className="h-10 w-10 mx-auto text-emerald-400 mb-3" />
            <h1 className="text-xl font-bold mb-2">Déjà désabonné</h1>
            <p className="text-sm text-white/60">{email || 'Cette adresse'} ne reçoit plus nos emails.</p>
          </>
        )}
        {state === 'valid' && (
          <>
            <h1 className="text-xl font-bold mb-2">Confirmer le désabonnement</h1>
            <p className="text-sm text-white/60 mb-5">Tu ne recevras plus d'emails NoirFlix à <strong>{email}</strong>.</p>
            <button onClick={confirm} className="w-full rounded-full bg-pink-neon text-black font-semibold py-3 hover:opacity-90">
              Confirmer
            </button>
          </>
        )}
        {state === 'confirming' && <Loader2 className="h-10 w-10 animate-spin mx-auto text-cyan-neon" />}
        {state === 'done' && (
          <>
            <CheckCircle2 className="h-10 w-10 mx-auto text-emerald-400 mb-3" />
            <h1 className="text-xl font-bold mb-2">C'est fait</h1>
            <p className="text-sm text-white/60">{email} ne recevra plus nos emails.</p>
          </>
        )}
        {state === 'error' && (
          <>
            <XCircle className="h-10 w-10 mx-auto text-red-400 mb-3" />
            <h1 className="text-xl font-bold mb-2">Erreur</h1>
            <p className="text-sm text-white/60">Une erreur est survenue. Réessaie plus tard.</p>
          </>
        )}
      </div>
    </main>
  )
}
