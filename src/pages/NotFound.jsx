import { motion } from 'framer-motion'
import { Compass, Home, CalendarDays } from 'lucide-react'
import { Button } from '../components/ui'
import Logo from '../components/layout/Logo'
import { useI18n } from '../i18n'
import { useAuth } from '../context/AuthContext'

export default function NotFound() {
  const { t } = useI18n()
  const { user } = useAuth()
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-mesh px-4 text-center">
      <Logo className="mb-10" />
      <motion.div initial={{ scale: 0.6, rotate: -20, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 14 }} className="relative mb-6">
        <div className="absolute inset-0 animate-float rounded-full bg-fuchsia-300/40 blur-2xl" />
        <div className="relative flex size-28 items-center justify-center rounded-[2rem] bg-gradient-to-br from-brand-600 via-fuchsia-500 to-orange-400 text-white shadow-2xl">
          <Compass className="size-14 animate-[spin_12s_linear_infinite]" />
        </div>
      </motion.div>
      <p className="text-gradient text-6xl font-extrabold">404</p>
      <h1 className="mt-2 text-2xl font-extrabold text-slate-900">{t('notFound.title')}</h1>
      <p className="mt-2 max-w-md text-slate-600">{t('notFound.text')}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button icon={Home} to={user ? '/dashboard' : '/'}>{t('notFound.home')}</Button>
        <Button variant="secondary" icon={CalendarDays} to="/calendar">{t('nav.calendar')}</Button>
      </div>
    </div>
  )
}
