import { useT } from '../i18n'

export function Footer() {
  const t = useT()
  return (
    <footer className="border-t border-white/10 px-5 py-10 text-center">
      <p className="text-3xl font-bold text-memory">{t.finalLine}</p>
      <p className="mt-6 text-sm text-slate-300">{t.footer}</p>
    </footer>
  )
}
