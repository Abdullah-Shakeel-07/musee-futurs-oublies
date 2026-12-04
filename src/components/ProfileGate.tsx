import { useEffect, type ReactNode } from 'react'
import { startSync } from '../lib/progressSync'
import { useProfileSession } from '../store/profileSession'
import { useMuseumStore } from '../store/useMuseumStore'

const TEXT = {
  fr: {
    title: 'Le Musée des Futurs Oubliés',
    pick: 'Qui visite le musée ?',
    hint: 'Chaque profil garde sa propre progression.',
    guest: 'Continuer en invité',
    guestHint: 'rien n’est enregistré',
    checking: 'Connexion au musée…',
    error: 'Impossible de charger ce profil. Réessayez.',
  },
  en: {
    title: 'The Museum of Forgotten Futures',
    pick: 'Who is visiting?',
    hint: 'Each profile keeps its own progress.',
    guest: 'Continue as guest',
    guestHint: 'nothing is saved',
    checking: 'Connecting to the museum…',
    error: 'Could not load this profile. Please try again.',
  },
}

/** Profile picker (two hardcoded profiles, no password). Renders the app once a profile is loaded. */
export function ProfileGate({ children }: { children: ReactNode }) {
  const { status, profiles, error, init, pick } = useProfileSession()
  const language = useMuseumStore((s) => s.language)
  const t = TEXT[language]

  useEffect(() => {
    void init()
  }, [init])

  useEffect(() => (status === 'ready' ? startSync() : undefined), [status])

  if (status === 'ready' || status === 'offline') return <>{children}</>

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-night px-5 text-center text-slate-100">
      <h1 className="font-display text-2xl font-extrabold tracking-wider sm:text-4xl">{t.title}</h1>
      {status === 'checking' ? (
        <p role="status" className="text-slate-300">
          {t.checking}
        </p>
      ) : (
        <section aria-labelledby="pick-title" className="flex flex-col items-center gap-4">
          <h2 id="pick-title" className="text-lg font-semibold">
            {t.pick}
          </h2>
          <div role="group" aria-labelledby="pick-title" className="flex flex-col gap-3 sm:flex-row">
            {profiles.filter((p) => p.id !== 'guest').map((p, i) => (
              <button
                key={p.id}
                type="button"
                data-primary={i === 0 ? '' : undefined}
                autoFocus={i === 0}
                onClick={() => void pick(p.id)}
                className="min-w-48 rounded-2xl border border-white/25 bg-white/5 px-8 py-5 text-lg font-semibold hover:border-future hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-future"
              >
                <span className="block text-2xl">{p.name}</span>
                <span className="block text-sm font-normal text-slate-300">{p.label[language]}</span>
              </button>
            ))}
          </div>
          {profiles.some((p) => p.id === 'guest') && (
            <button
              type="button"
              onClick={() => void pick('guest')}
              className="rounded-full border border-white/25 px-6 py-2 text-base font-medium hover:border-future hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-future"
            >
              {t.guest}
              <span className="ml-2 text-sm font-normal text-slate-300">{t.guestHint}</span>
            </button>
          )}
          <p className="text-sm text-slate-300">{t.hint}</p>
          {error && (
            <p role="alert" className="text-sm text-red-300">
              {t.error}
            </p>
          )}
        </section>
      )}
    </main>
  )
}
