import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell, CheckCheck, Megaphone, Users, Mail, ShieldCheck, Calendar, MessageSquareHeart, Ticket, ListTodo } from 'lucide-react'
import { useCollection } from '../../hooks/useData'
import { useAuth } from '../../context/AuthContext'
import { useI18n } from '../../i18n'
import { db } from '../../lib/db'
import { timeAgo, cn } from '../../lib/utils'

export const NOTE_ICONS = {
  announcement: Megaphone,
  team: Users,
  invitation: Mail,
  approval: ShieldCheck,
  admin: ShieldCheck,
  event: Calendar,
  feedback: MessageSquareHeart,
  registration: Ticket,
  task: ListTodo,
}

export async function markAllRead(list) {
  await db.batch(list.filter((n) => !n.read).map((n) => ({ type: 'update', col: 'notifications', id: n.id, data: { read: true } })))
}

export default function NotificationBell() {
  const { user } = useAuth()
  const { t, tr, lang } = useI18n()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const { data } = useCollection('notifications', [['userId', '==', user.id]], { sort: (a, b) => b.createdAt - a.createdAt })
  const unread = data.filter((n) => !n.read)
  const mountedAt = useRef(Date.now())
  const shown = useRef(new Set())

  // Browser push notifications while the app is open (F6)
  useEffect(() => {
    if (!user.notifyBrowser || typeof Notification === 'undefined' || Notification.permission !== 'granted') return
    for (const n of data) {
      if (!n.read && n.createdAt > mountedAt.current && !shown.current.has(n.id)) {
        shown.current.add(n.id)
        try {
          new Notification(tr(n.title), { body: tr(n.body), icon: '/favicon.svg' })
        } catch {
          /* some browsers need a service worker */
        }
      }
    }
  }, [data, user.notifyBrowser, tr])

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const openNote = async (n) => {
    setOpen(false)
    if (!n.read) await db.update('notifications', n.id, { read: true })
    if (n.link) navigate(n.link)
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative flex size-9 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
        aria-label={t('nav.notifications')}
      >
        <Bell className={cn('size-[18px]', unread.length && 'animate-[wiggle_1s_ease-in-out]')} />
        <AnimatePresence>
          {unread.length > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-gradient-to-r from-rose-500 to-pink-500 px-1 text-[10px] font-bold text-white ring-2 ring-white"
            >
              {unread.length > 9 ? '9+' : unread.length}
            </motion.span>
          )}
        </AnimatePresence>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <p className="font-bold text-slate-900">{t('nav.notifications')}</p>
              {unread.length > 0 && (
                <button onClick={() => markAllRead(data)} className="flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-800">
                  <CheckCheck className="size-3.5" /> {t('notes.markAll')}
                </button>
              )}
            </div>
            <div className="scrollbar-thin max-h-96 overflow-y-auto">
              {data.length === 0 && <p className="px-4 py-10 text-center text-sm text-slate-500">{t('notes.empty')}</p>}
              {data.slice(0, 8).map((n) => {
                const Icon = NOTE_ICONS[n.kind] || Bell
                return (
                  <button key={n.id} onClick={() => openNote(n)} className={cn('flex w-full gap-3 px-4 py-3 text-left transition hover:bg-slate-50', !n.read && 'bg-brand-50/50')}>
                    <div className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl', !n.read ? 'bg-gradient-to-br from-brand-500 to-fuchsia-500 text-white' : 'bg-slate-100 text-slate-500')}>
                      <Icon className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={cn('text-sm', !n.read ? 'font-bold text-slate-900' : 'font-medium text-slate-700')}>{tr(n.title)}</p>
                      <p className="line-clamp-2 text-xs text-slate-500">{tr(n.body)}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">{timeAgo(n.createdAt, lang)}</p>
                    </div>
                    {!n.read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand-500" aria-label={t('notes.unread')} />}
                  </button>
                )
              })}
            </div>
            <Link to="/notifications" onClick={() => setOpen(false)} className="block border-t border-slate-100 py-2.5 text-center text-sm font-semibold text-brand-600 hover:bg-slate-50">
              {t('notes.viewAll')}
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
