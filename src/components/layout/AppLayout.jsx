import { useState, useEffect, useRef } from 'react'
import { NavLink, Outlet, useLocation, useNavigate, Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  LayoutDashboard,
  CalendarSearch,
  Ticket,
  MessagesSquare,
  CalendarHeart,
  Building2,
  PlusCircle,
  BarChart3,
  Settings2,
  ShieldCheck,
  Menu,
  X,
  LogOut,
  UserCircle2,
  WifiOff,
  Clock,
  Megaphone,
  FlaskConical,
} from 'lucide-react'
import Logo from './Logo'
import LanguageSwitcher from './LanguageSwitcher'
import NotificationBell from './NotificationBell'
import { useAuth } from '../../context/AuthContext'
import { useI18n } from '../../i18n'
import { useCollection, useOnline } from '../../hooks/useData'
import { Avatar, Badge, InstitutionLogo } from '../ui'
import { isAdmin } from '../../lib/api'
import { isOrgAdmin, canCreateEvents, roleOf } from '../../lib/roles'
import { IS_DEMO } from '../../lib/config'
import { ROLE_BADGE } from '../../lib/constants'
import { cn } from '../../lib/utils'

function useNav(user) {
  const items = [
    { to: '/dashboard', icon: LayoutDashboard, key: 'nav.dashboard' },
    { to: '/events', icon: CalendarSearch, key: 'nav.events', end: true },
    { to: '/tickets', icon: Ticket, key: 'nav.tickets' },
    { to: '/chats', icon: MessagesSquare, key: 'nav.chats' },
    { to: '/calendar', icon: CalendarHeart, key: 'nav.calendar' },
    { to: '/institutions', icon: Building2, key: 'nav.institutions' },
  ]
  const manage = []
  // Only institution admins create events and manage the institution
  if (canCreateEvents(user)) manage.push({ to: '/events/new', icon: PlusCircle, key: 'nav.createEvent' })
  if (isOrgAdmin(user) || isAdmin(user)) manage.push({ to: '/reports', icon: BarChart3, key: 'nav.reports' })
  if (isOrgAdmin(user)) manage.push({ to: '/manage', icon: Settings2, key: 'nav.manage' })
  if (isAdmin(user)) manage.push({ to: '/admin', icon: ShieldCheck, key: 'nav.admin' })
  return { items, manage }
}

function NavItem({ item, onClick }) {
  const { t } = useI18n()
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          // Tighter rows on short screens so every menu item (Admin too) fits without scrolling
          'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors [@media(max-height:760px)]:py-1.5',
          isActive ? 'text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span layoutId="nav-active" className="absolute inset-0 rounded-xl bg-gradient-to-r from-brand-600 to-fuchsia-500 shadow-glow" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />
          )}
          <item.icon className="relative size-[18px] shrink-0" />
          <span className="relative truncate">{t(item.key)}</span>
        </>
      )}
    </NavLink>
  )
}

function Sidebar({ onNavigate }) {
  const { user, institution } = useAuth()
  const { t } = useI18n()
  const { items, manage } = useNav(user)
  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-4 pt-5">
        <Logo to="/dashboard" />
      </div>
      {institution && (
        <Link to={`/institutions/${institution.id}`} onClick={onNavigate} className="mx-3 mb-3 flex items-center gap-3 rounded-2xl bg-gradient-to-br from-slate-50 to-brand-50/60 p-3 ring-1 ring-slate-200/70 transition hover:ring-brand-200">
          <InstitutionLogo inst={institution} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-800">{institution.name}</p>
            <p className="truncate text-xs text-slate-500">{institution.district}</p>
          </div>
        </Link>
      )}
      <nav className="scrollbar-thin flex-1 space-y-1 overflow-y-auto px-3" aria-label="Main">
        {items.map((it) => (
          <NavItem key={it.to} item={it} onClick={onNavigate} />
        ))}
        {manage.length > 0 && (
          <>
            <p className="px-3 pb-1 pt-5 text-[11px] font-bold uppercase tracking-wider text-slate-400 [@media(max-height:760px)]:pt-3">{t('nav.manageSection')}</p>
            {manage.map((it) => (
              <NavItem key={it.to} item={it} onClick={onNavigate} />
            ))}
          </>
        )}
      </nav>
      {/* Decorative card: hidden on short screens so it never covers menu items */}
      <div className="m-3 rounded-2xl bg-gradient-to-br from-brand-600 via-fuchsia-500 to-orange-400 p-4 text-white shadow-glow [@media(max-height:900px)]:hidden">
        <p className="text-sm font-bold">{t('nav.tagline')}</p>
        <p className="mt-1 text-xs text-white/85">{t('nav.taglineSub')}</p>
      </div>
    </div>
  )
}

function UserMenu() {
  const { user, signOut } = useAuth()
  const { t } = useI18n()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 rounded-xl p-1 pr-2 transition hover:bg-slate-100" aria-label={t('nav.account')} aria-expanded={open}>
        <Avatar name={user.name} size="sm" />
        <span className="hidden max-w-32 truncate text-sm font-semibold text-slate-700 md:block">{user.name}</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            className="absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-2xl bg-white p-1.5 shadow-2xl ring-1 ring-slate-200"
          >
            <div className="flex items-center gap-3 px-3 py-3">
              <Avatar name={user.name} />
              <div className="min-w-0">
                <p className="truncate font-bold text-slate-900">{user.name}</p>
                <p className="truncate text-xs text-slate-500">{user.email}</p>
                <Badge color={ROLE_BADGE[roleOf(user)]} className="mt-1">{t(`role.${roleOf(user)}`)}</Badge>
              </div>
            </div>
            <div className="my-1 h-px bg-slate-100" />
            <button onClick={() => { setOpen(false); navigate('/profile') }} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
              <UserCircle2 className="size-4" /> {t('nav.profile')}
            </button>
            <button onClick={async () => { await signOut(); navigate('/') }} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-rose-600 hover:bg-rose-50">
              <LogOut className="size-4" /> {t('nav.signOut')}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function NoticeBanner() {
  const { tr } = useI18n()
  const { data } = useCollection('notices', [['active', '==', true]], { sort: (a, b) => b.createdAt - a.createdAt })
  const [hidden, setHidden] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem('ue:hiddenNotices') || '[]')
    } catch {
      return []
    }
  })
  const notice = data.find((n) => !hidden.includes(n.id))
  if (!notice) return null
  const hide = () => {
    const next = [...hidden, notice.id]
    setHidden(next)
    sessionStorage.setItem('ue:hiddenNotices', JSON.stringify(next))
  }
  return (
    <div className="flex items-center gap-3 bg-gradient-to-r from-brand-600 via-fuchsia-500 to-orange-400 px-4 py-2 text-sm text-white">
      <Megaphone className="size-4 shrink-0" />
      <p className="flex-1">{tr(notice.translations) || notice.text}</p>
      <button onClick={hide} aria-label="Dismiss" className="rounded-lg p-1 hover:bg-white/20">
        <X className="size-4" />
      </button>
    </div>
  )
}

export default function AppLayout() {
  const { user } = useAuth()
  const { t } = useI18n()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const online = useOnline()

  useEffect(() => setMobileOpen(false), [location.pathname])

  return (
    <div className="min-h-screen bg-mesh">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200/70 bg-white/80 backdrop-blur-xl lg:block">
        <Sidebar />
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div className="fixed inset-0 z-40 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
            <motion.aside
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: 'spring', stiffness: 380, damping: 36 }}
              className="absolute inset-y-0 left-0 w-72 bg-white shadow-2xl"
            >
              <Sidebar onNavigate={() => setMobileOpen(false)} />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="lg:pl-64">
        <NoticeBanner />
        <header className="sticky top-0 z-20 flex h-16 min-w-0 items-center gap-1.5 border-b border-slate-200/60 bg-white/70 px-4 backdrop-blur-xl sm:px-6">
          <button className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setMobileOpen(true)} aria-label={t('nav.menu')}>
            <Menu className="size-5" />
          </button>
          <div className="min-w-0 lg:hidden">
            <Logo to="/dashboard" />
          </div>
          <div className="flex-1" />
          {IS_DEMO && (
            <span className="hidden sm:block">
              <Badge color="amber" icon={FlaskConical}>{t('demo.badge')}</Badge>
            </span>
          )}
          {!online && (
            <span title={t('common.offline')} className="flex items-center">
              <Badge color="red" icon={WifiOff}><span className="hidden max-w-64 truncate md:inline">{t('common.offline')}</span></Badge>
            </span>
          )}
          <LanguageSwitcher />
          <NotificationBell />
          <UserMenu />
        </header>

        {!user.approved && (
          <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-6 py-2.5 text-sm text-amber-900">
            <Clock className="size-4 shrink-0" />
            <span>{t('auth.pendingBanner')}</span>
          </div>
        )}

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <motion.div key={location.pathname} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: 'easeOut' }}>
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  )
}
