import { motion } from 'framer-motion'
import { Languages, Users, ShieldCheck } from 'lucide-react'
import { useI18n } from '../../i18n'
import { LogoMark } from '../../components/layout/Logo'

// Two-column frame shared by login, sign-up and onboarding screens
export default function AuthShell({ title, subtitle, children, wide }) {
  const { t } = useI18n()
  const points = [
    { icon: Languages, text: t('auth.side.p1') },
    { icon: Users, text: t('auth.side.p2') },
    { icon: ShieldCheck, text: t('auth.side.p3') },
  ]
  return (
    <div className={`mx-auto grid max-w-6xl items-stretch gap-8 ${wide ? '' : 'lg:grid-cols-[1fr_1.05fr]'}`}>
      {!wide && (
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="relative hidden overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-700 via-fuchsia-600 to-orange-400 p-10 text-white shadow-glow lg:block"
        >
          <div className="absolute -left-16 -top-16 size-72 animate-float rounded-full bg-white/10 blur-2xl" />
          <div className="absolute -bottom-20 -right-10 size-80 animate-float-slow rounded-full bg-amber-300/20 blur-2xl" />
          <LogoMark className="relative size-14" />
          <h2 className="relative mt-8 text-3xl font-extrabold leading-tight">{t('auth.side.title')}</h2>
          <p className="relative mt-3 text-white/85">{t('auth.side.subtitle')}</p>
          <ul className="relative mt-10 space-y-4">
            {points.map((p, i) => (
              <motion.li key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.1 }} className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
                  <p.icon className="size-5" />
                </span>
                <span className="text-sm font-medium">{p.text}</span>
              </motion.li>
            ))}
          </ul>
          <div className="relative mt-12 flex gap-2 text-2xl">
            <span className="rounded-2xl bg-white/15 px-3 py-2 backdrop-blur" lang="si">ආයුබෝවන්</span>
            <span className="rounded-2xl bg-white/15 px-3 py-2 backdrop-blur" lang="ta">வணக்கம்</span>
            <span className="rounded-2xl bg-white/15 px-3 py-2 backdrop-blur">Hello</span>
          </div>
        </motion.div>
      )}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card p-6 sm:p-10">
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>}
        <div className="mt-7">{children}</div>
      </motion.div>
    </div>
  )
}

export function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="size-4" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}
