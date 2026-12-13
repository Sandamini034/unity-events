import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { MessagesSquare, Users, ShieldCheck, ArrowLeft, Languages } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../i18n'
import { useCollection } from '../hooks/useData'
import { useInstitutionMap } from '../hooks/useEvents'
import { PageHeader, Card, EmptyState, Button } from '../components/ui'
import ChatRoom from '../components/chat/ChatRoom'
import { isPast } from '../lib/api'
import { isOrgAdmin, isEventCoordinator } from '../lib/roles'
import { teamMeta } from '../lib/teams'
import { cn } from '../lib/utils'

export default function Chats() {
  const { user } = useAuth()
  const { t, tr } = useI18n()
  const [params, setParams] = useSearchParams()
  const { map: instMap } = useInstitutionMap()
  const { data: regs } = useCollection('registrations', [['userId', '==', user.id]])
  const { data: teams } = useCollection('teams', [['memberIds', 'array-contains', user.id]])
  // Events this person coordinates: every event of their institution if they are its admin,
  // and the events where they were made a coordinator
  const { data: instEvents } = useCollection('events', [['institutionIds', 'array-contains', user.institutionId || '-']], { enabled: isOrgAdmin(user) })
  const { data: givenEvents } = useCollection('events', [['coordinatorIds', 'array-contains', user.id]])
  const orgEvents = useMemo(() => [...instEvents, ...givenEvents.filter((e) => isEventCoordinator(e, user))], [instEvents, givenEvents, user])
  const { data: events } = useCollection('events')
  const evMap = Object.fromEntries(events.map((e) => [e.id, e]))

  // Chats this person may join: event chats (approved), team chats, organiser chats
  const chats = useMemo(() => {
    const list = []
    for (const r of regs.filter((x) => x.status === 'approved')) {
      const e = evMap[r.eventId]
      if (e) list.push({ id: `event_${e.id}`, kind: 'event', event: e, title: e.title, sub: t('chat.event') })
    }
    for (const tm of teams) {
      const e = evMap[tm.eventId]
      if (e && e.teamsPublished) list.push({ id: `team_${tm.id}`, kind: 'team', event: e, title: t('chat.team', { name: tr(teamMeta(tm)) }), sub: e.title })
    }
    for (const e of orgEvents) {
      list.push({ id: `event_${e.id}`, kind: 'event', event: e, title: e.title, sub: t('chat.event') })
      if (e.coOrganiserIds?.length) list.push({ id: `org_${e.id}`, kind: 'org', event: e, title: e.title, sub: t('chat.organiser') })
    }
    const seen = new Set()
    return list
      .filter((c) => (seen.has(c.id) ? false : seen.add(c.id)))
      .sort((a, b) => Number(isPast(a.event)) - Number(isPast(b.event)) || a.event.startAt - b.event.startAt)
  }, [regs, teams, orgEvents, evMap, t, tr])

  const activeId = params.get('c')
  const active = chats.find((c) => c.id === activeId) || null
  const [mobileList, setMobileList] = useState(!activeId)
  const open = (id) => {
    setParams({ c: id }, { replace: true })
    setMobileList(false)
  }
  const ICON = { event: MessagesSquare, team: Users, org: ShieldCheck }
  const COLOR = { event: 'from-brand-500 to-fuchsia-500', team: 'from-teal-400 to-emerald-500', org: 'from-orange-400 to-pink-500' }

  if (chats.length === 0)
    return (
      <div>
        <PageHeader icon={MessagesSquare} title={t('chats.title')} subtitle={t('chats.subtitle')} />
        <Card>
          <EmptyState icon={Languages} title={t('chats.none')} description={t('chats.noneText')} action={<Button to="/events">{t('dash.explore')}</Button>} />
        </Card>
      </div>
    )

  const current = active || (typeof window !== 'undefined' && window.innerWidth >= 1024 ? chats[0] : null)

  return (
    <div>
      <PageHeader icon={MessagesSquare} title={t('chats.title')} subtitle={t('chats.subtitle')} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[320px_1fr]">
        <Card className={cn('overflow-hidden', !mobileList && current && 'hidden lg:block')}>
          <ul className="scrollbar-thin max-h-[70vh] divide-y divide-slate-100 overflow-y-auto">
            {chats.map((c, i) => {
              const Icon = ICON[c.kind]
              return (
                <motion.li key={c.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}>
                  <button onClick={() => open(c.id)} className={cn('flex w-full items-center gap-3 px-4 py-3 text-left transition', current?.id === c.id ? 'bg-brand-50' : 'hover:bg-slate-50', isPast(c.event) && 'opacity-60')}>
                    <span className={`flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${COLOR[c.kind]} text-white`}>
                      <Icon className="size-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold text-slate-800">{c.title}</span>
                      <span className="block truncate text-xs text-slate-500">{c.sub}</span>
                    </span>
                  </button>
                </motion.li>
              )
            })}
          </ul>
        </Card>
        {current && (
          <div className={cn(mobileList && 'hidden lg:block')}>
            <button onClick={() => setMobileList(true)} className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 lg:hidden">
              <ArrowLeft className="size-4" /> {t('chats.all')}
            </button>
            <ChatRoom key={current.id} chatId={current.id} event={current.event} title={current.title} subtitle={current.sub} instMap={instMap} canPost={!isPast(current.event) || current.kind !== 'event'} />
          </div>
        )}
      </div>
    </div>
  )
}
