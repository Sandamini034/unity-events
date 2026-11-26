import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell, CheckCheck, Trash2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../i18n'
import { useCollection } from '../hooks/useData'
import { Button, Card, EmptyState, IconButton, PageHeader, Tabs, Skeleton } from '../components/ui'
import { NOTE_ICONS, markAllRead } from '../components/layout/NotificationBell'
import { db } from '../lib/db'
import { cn, timeAgo, fmtDate } from '../lib/utils'

export default function Notifications() {
  const { user } = useAuth()
  const { t, tr, lang } = useI18n()
  const navigate = useNavigate()
  const [filter, setFilter] = useState('all')
  const { data, loading } = useCollection('notifications', [['userId', '==', user.id]], { sort: (a, b) => b.createdAt - a.createdAt })
  const unread = data.filter((n) => !n.read)
  const shown = filter === 'unread' ? unread : data

  const open = async (n) => {
    if (!n.read) await db.update('notifications', n.id, { read: true })
    if (n.link) navigate(n.link)
  }

  // Group by day so a long list is easy to scan
  const groups = []
  for (const n of shown) {
    const day = fmtDate(n.createdAt, lang, { weekday: 'long', day: 'numeric', month: 'long', year: undefined })
    if (!groups.length || groups.at(-1).day !== day) groups.push({ day, items: [] })
    groups.at(-1).items.push(n)
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        icon={Bell}
        title={t('nav.notifications')}
        subtitle={t('notes.subtitle', { n: unread.length })}
        actions={unread.length > 0 && <Button variant="soft" icon={CheckCheck} onClick={() => markAllRead(data)}>{t('notes.markAll')}</Button>}
      />
      <Tabs
        className="mb-5"
        value={filter}
        onChange={setFilter}
        tabs={[
          { id: 'all', label: t('notes.all'), count: data.length },
          { id: 'unread', label: t('notes.unreadTab'), count: unread.length },
        ]}
      />
      {loading ? (
        <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20" />)}</div>
      ) : shown.length === 0 ? (
        <Card><EmptyState icon={Bell} title={t('notes.empty')} description={t('notes.emptyText')} /></Card>
      ) : (
        <div className="space-y-6">
          {groups.map((g) => (
            <section key={g.day}>
              <p className="mb-2 px-1 text-xs font-bold uppercase tracking-wider text-slate-400">{g.day}</p>
              <Card className="divide-y divide-slate-100 overflow-hidden">
                <AnimatePresence initial={false}>
                  {g.items.map((n) => {
                    const Icon = NOTE_ICONS[n.kind] || Bell
                    return (
                      <motion.div key={n.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, height: 0 }} className={cn('group flex items-start gap-3 px-4 py-3.5 transition hover:bg-slate-50', !n.read && 'bg-brand-50/40')}>
                        <button onClick={() => open(n)} className="flex min-w-0 flex-1 items-start gap-3 text-left">
                          <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl', !n.read ? 'bg-gradient-to-br from-brand-500 to-fuchsia-500 text-white shadow-glow' : 'bg-slate-100 text-slate-500')}>
                            <Icon className="size-[18px]" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className={cn('block text-sm', !n.read ? 'font-bold text-slate-900' : 'font-semibold text-slate-700')}>{tr(n.title)}</span>
                            <span className="block text-sm text-slate-500">{tr(n.body)}</span>
                            <span className="mt-0.5 block text-xs text-slate-400">{timeAgo(n.createdAt, lang)}</span>
                          </span>
                        </button>
                        {!n.read && <span className="mt-2 size-2 shrink-0 rounded-full bg-brand-500" aria-label={t('notes.unread')} />}
                        <IconButton icon={Trash2} label={t('common.delete')} className="opacity-60 group-hover:opacity-100" onClick={() => db.remove('notifications', n.id)} />
                      </motion.div>
                    )
                  })}
                </AnimatePresence>
              </Card>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
