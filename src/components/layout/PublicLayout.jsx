import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Menu, X, Heart, FlaskConical } from 'lucide-react'
import Logo from './Logo'
import LanguageSwitcher from './LanguageSwitcher'
import { Button } from '../ui'
import { useI18n } from '../../i18n'
import { IS_DEMO } from '../../lib/config'
import { cn } from '../../lib/utils'

export default function PublicLayout() {
  const { t } = useI18n()
  const location = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const isLanding = location.pathname === '/'

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => setOpen(false), [location.pathname, location.hash])

  const links = [
    { href: '/#features', label: t('landing.nav.features') },
    { href: '/#how', label: t('landing.nav.how') },
    { href: '/#pricing', label: t('landing.nav.pricing') },
  ]
  const pages = [
    { to: '/calendar', label: t('nav.calendar') },
    { to: '/institutions', label: t('nav.institutions') },
  ]

  return (
    <div className="flex min-h-screen flex-col bg-mesh">
      <header className={cn('sticky top-0 z-40 transition-all duration-300', scrolled || !isLanding ? 'border-b border-slate-200/60 bg-white/75 shadow-sm backdrop-blur-xl' : 'bg-transparent')}>
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
          <Logo />
          <nav className="ml-6 hidden items-center gap-1 md:flex">
            {links.map((l) => (
              <a key={l.href} href={l.href} className="rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-white/70 hover:text-slate-900">
                {l.label}
              </a>
            ))}
            {pages.map((p) => (
              <NavLink key={p.to} to={p.to} className={({ isActive }) => cn('rounded-xl px-3 py-2 text-sm font-semibold transition hover:bg-white/70', isActive ? 'text-brand-700' : 'text-slate-600 hover:text-slate-900')}>
                {p.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex-1" />
          <LanguageSwitcher />
          <div className="hidden items-center gap-2 sm:flex">
            <Button variant="ghost" size="sm" to="/login">{t('auth.login')}</Button>
            <Button size="sm" to="/signup">{t('auth.getStarted')}</Button>
          </div>
          <button className="rounded-xl p-2 text-slate-700 hover:bg-slate-100 md:hidden" onClick={() => setOpen((o) => !o)} aria-label={t('nav.menu')}>
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
        <AnimatePresence>
          {open && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-slate-100 bg-white md:hidden">
              <div className="space-y-1 px-4 py-3">
                {links.map((l) => (
                  <a key={l.href} href={l.href} className="block rounded-xl px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50">{l.label}</a>
                ))}
                {pages.map((p) => (
                  <Link key={p.to} to={p.to} className="block rounded-xl px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50">{p.label}</Link>
                ))}
                <div className="flex gap-2 pt-2">
                  <Button variant="secondary" className="flex-1" to="/login">{t('auth.login')}</Button>
                  <Button className="flex-1" to="/signup">{t('auth.getStarted')}</Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">
        {!isLanding ? (
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <Outlet />
          </div>
        ) : (
          <Outlet />
        )}
      </main>

      <footer className="border-t border-slate-200/70 bg-white/70 backdrop-blur">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-4 lg:px-8">
          <div className="md:col-span-2">
            <Logo />
            <p className="mt-3 max-w-md text-sm text-slate-500">{t('footer.about')}</p>
            {IS_DEMO && (
              <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                <FlaskConical className="size-3.5" /> {t('demo.footer')}
              </p>
            )}
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">{t('footer.explore')}</p>
            <ul className="mt-3 space-y-2 text-sm text-slate-500">
              <li><Link className="hover:text-brand-700" to="/calendar">{t('nav.calendar')}</Link></li>
              <li><Link className="hover:text-brand-700" to="/institutions">{t('nav.institutions')}</Link></li>
              <li><a className="hover:text-brand-700" href="/#pricing">{t('landing.nav.pricing')}</a></li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">{t('footer.privacy')}</p>
            <p className="mt-3 text-sm text-slate-500">{t('footer.privacyText')}</p>
          </div>
        </div>
        <div className="border-t border-slate-100 py-4 text-center text-xs text-slate-400">
          <span className="inline-flex items-center gap-1">
            © {new Date().getFullYear()} UnityEvents · {t('footer.made')} <Heart className="size-3 fill-rose-500 text-rose-500" />
          </span>
        </div>
      </footer>
    </div>
  )
}
