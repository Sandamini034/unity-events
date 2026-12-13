import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Ticket,
  CalendarCheck2,
  Users,
  Award,
  PlusCircle,
  CalendarSearch,
  Handshake,
  Languages,
  Building2,
  ShieldAlert,
  UserCheck,
  Mail,
  ArrowRight,
  Clock,
  CalendarHeart,
  Sparkles,
  CreditCard,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../i18n'
import { useCollection } from '../hooks/useData'
import { useVisibleEvents, useInstitutionMap } from '../hooks/useEvents'
import { Button, Card, CardHeader, StatCard, EmptyState, Alert, Badge, ProgressBar, stagger } from '../components/ui'
import EventCard from '../components/events/EventCard'
import { JoinOrRegister } from './auth/Onboarding'
import { isAdmin, isPast, isActiveEvent } from '../lib/api'
import { isOrgAdmin, canCreateEvents } from '../lib/roles'
import { FESTIVALS } from '../lib/festivals'
import { planOf, fmtLimit } from '../lib/plans'
import { fmtDate, monthKey } from '../lib/utils'

function Hero() {
  const { user, institution } = useAuth()
  const { t, lang } = useI18n()
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'dash.morning' : hour < 17 ? 'dash.afternoon' : 'dash.evening'
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative mb-6 overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-700 via-fuchsia-600 to-orange-400 bg-[length:200%_200%] p-6 text-white shadow-glow animate-gradient sm:p-8"
    >
      <div className="absolute -right-10 -top-16 size-64 animate-float rounded-full bg-white/10 blur-xl" />
      <div className="absolute -bottom-20 left-1/3 size-56 animate-float-slow rounded-full bg-amber-200/20 blur-xl" />
      <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-semibold text-white/80">{fmtDate(Date.now(), lang, { weekday: 'long', month: 'long' })}</p>
          <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">
            {t(greet)}, {user.name.split(' ')[0]}! 👋
          </h1>
          <p className="mt-2 max-w-xl text-white/85">{institution ? t('dash.heroSub', { inst: institution.name }) : t('dash.heroSubNoInst')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canCreateEvents(user) && (
            <Button to="/events/new" variant="secondary" icon={PlusCircle} className="border-0 bg-white text-brand-700">
              {t('nav.createEvent')}
            </Button>
          )}
          <Button to="/events" icon={CalendarSearch} className="bg-white/15 shadow-none ring-1 ring-white/40 backdrop-blur hover:bg-white/25">
            {t('dash.explore')}
          </Button>
        </div>
      </div>
    </motion.div>
  )
}

function ParticipantStats({ regs, teams }) {
  const { t } = useI18n()
  const upcoming = regs.filter((r) => ['approved', 'pending'].includes(r.status) && !r.past)
  const attended = regs.filter((r) => r.checkInTime)
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <StatCard icon={Ticket} label={t('dash.stat.upcoming')} value={upcoming.length} color="from-brand-500 to-fuchsia-500" />
      <StatCard icon={CalendarCheck2} label={t('dash.stat.attended')} value={attended.length} color="from-teal-400 to-emerald-500" delay={0.05} />
      <StatCard icon={Users} label={t('dash.stat.teams')} value={teams.length} color="from-sky-500 to-indigo-500" delay={0.1} />
      <StatCard icon={Award} label={t('dash.stat.certificates')} value={attended.length} color="from-orange-400 to-pink-500" delay={0.15} />
    </div>
  )
}

function OrganiserStats({ events, regs, sub }) {
  const { t } = useI18n()
  const { user } = useAuth()
  const mine = events.filter((e) => e.institutionIds?.includes(user.institutionId))
  const active = mine.filter(isActiveEvent)
  const partners = new Set(mine.flatMap((e) => e.institutionIds).filter((id) => id !== user.institutionId))
  const pending = regs.filter((r) => r.status === 'pending' && active.some((e) => e.id === r.eventId))
  const translated = sub?.usage?.[monthKey()]?.translated || 0
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <StatCard icon={CalendarCheck2} label={t('dash.stat.active')} value={active.length} color="from-brand-500 to-fuchsia-500" />
      <StatCard icon={UserCheck} label={t('dash.stat.pendingRegs')} value={pending.length} color="from-amber-400 to-orange-500" delay={0.05} />
      <StatCard icon={Handshake} label={t('dash.stat.partners')} value={partners.size} color="from-teal-400 to-emerald-500" delay={0.1} />
      <StatCard icon={Languages} label={t('dash.stat.translated')} value={translated} color="from-sky-500 to-indigo-500" delay={0.15} />
    </div>
  )
}

function AdminStats() {
  const { t } = useI18n()
  const { data: insts } = useCollection('institutions')
  const { data: users } = useCollection('users')
  const { data: events } = useCollection('events')
  const { data: reports } = useCollection('reports', [['status', '==', 'open']])
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <StatCard icon={Building2} label={t('dash.stat.institutions')} value={insts.filter((i) => i.status === 'approved').length} color="from-brand-500 to-fuchsia-500" />
      <StatCard icon={Users} label={t('dash.stat.users')} value={users.length} color="from-teal-400 to-emerald-500" delay={0.05} />
      <StatCard icon={CalendarCheck2} label={t('dash.stat.events')} value={events.length} color="from-sky-500 to-indigo-500" delay={0.1} />
      <StatCard icon={ShieldAlert} label={t('dash.stat.reports')} value={reports.length} color="from-rose-400 to-red-500" delay={0.15} />
    </div>
  )
}

function ActionItem({ icon: Icon, color, title, text, to, count }) {
  return (
    <Link to={to} className="group flex items-center gap-3 rounded-2xl p-3 transition hover:bg-slate-50">
      <div className={`flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${color} text-white`}>
        <Icon className="size-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-slate-800">{title}</p>
        <p className="truncate text-xs text-slate-500">{text}</p>
      </div>
      {count > 0 && <Badge color="red">{count}</Badge>}
      <ArrowRight className="size-4 text-slate-300 transition group-hover:translate-x-1 group-hover:text-brand-500" />
    </Link>
  )
}

function ToDo() {
  const { user } = useAuth()
  const { t } = useI18n()
  const coord = isOrgAdmin(user)
  const admin = isAdmin(user)
  const { data: pendingMembers } = useCollection('users', [['institutionId', '==', user.institutionId || '-']], { enabled: coord })
  const { data: invites } = useCollection('invitations', [['toInstitutionId', '==', user.institutionId || '-']], { enabled: coord })
  const { data: pendingInst } = useCollection('institutions', [['status', '==', 'pending']], { enabled: admin })
  const { data: reports } = useCollection('reports', [['status', '==', 'open']], { enabled: admin })
  const { data: planReqs } = useCollection('planRequests', [['status', '==', 'pending']], { enabled: admin })
  const items = []
  if (coord) {
    const pm = pendingMembers.filter((u) => !u.approved).length
    const pi = invites.filter((i) => i.status === 'pending').length
    items.push({ icon: UserCheck, color: 'from-amber-400 to-orange-500', title: t('dash.todo.members'), text: t('dash.todo.membersText'), to: '/manage?tab=members', count: pm })
    items.push({ icon: Mail, color: 'from-brand-500 to-fuchsia-500', title: t('dash.todo.invites'), text: t('dash.todo.invitesText'), to: '/manage?tab=invitations', count: pi })
  }
  if (admin) {
    items.push({ icon: Building2, color: 'from-brand-500 to-fuchsia-500', title: t('dash.todo.institutions'), text: t('dash.todo.institutionsText'), to: '/admin?tab=institutions', count: pendingInst.length })
    items.push({ icon: ShieldAlert, color: 'from-rose-400 to-red-500', title: t('dash.todo.reports'), text: t('dash.todo.reportsText'), to: '/admin?tab=moderation', count: reports.length })
    items.push({ icon: CreditCard, color: 'from-teal-400 to-emerald-500', title: t('dash.todo.plans'), text: t('dash.todo.plansText'), to: '/admin?tab=plans', count: planReqs.length })
  }
  if (!items.length) return null
  return (
    <Card>
      <CardHeader title={t('dash.todo.title')} icon={Sparkles} />
      <div className="p-2">
        {items.map((it) => (
          <ActionItem key={it.to} {...it} />
        ))}
      </div>
    </Card>
  )
}

function UsageCard({ sub, institutionId }) {
  const { t } = useI18n()
  const plan = planOf(sub)
  const used = sub?.usage?.[monthKey()]?.translated || 0
  const { data: events } = useCollection('events', [['hostInstitutionId', '==', institutionId]])
  const active = events.filter(isActiveEvent).length
  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <p className="font-bold text-slate-900">{t('dash.plan')}</p>
        <Badge color="brand">{t(`plan.${plan.id}`)}</Badge>
      </div>
      <div className="space-y-4 text-sm">
        <div>
          <div className="mb-1.5 flex justify-between text-slate-600">
            <span>{t('plan.translations')}</span>
            <span className="font-semibold">{used} / {fmtLimit(plan.translations)}</span>
          </div>
          <ProgressBar value={used} max={plan.translations} label={t('plan.translations')} />
        </div>
        <div>
          <div className="mb-1.5 flex justify-between text-slate-600">
            <span>{t('plan.activeEvents')}</span>
            <span className="font-semibold">{active} / {fmtLimit(plan.activeEvents)}</span>
          </div>
          <ProgressBar value={active} max={plan.activeEvents} label={t('plan.activeEvents')} />
        </div>
      </div>
      <Button to="/manage?tab=plan" variant="soft" size="sm" className="mt-4 w-full">{t('dash.managePlan')}</Button>
    </Card>
  )
}

function FestivalsCard() {
  const { t, tr, lang } = useI18n()
  const upcoming = FESTIVALS.filter((f) => new Date(f.date).getTime() > Date.now() - 86400000).slice(0, 3)
  return (
    <Card>
      <CardHeader title={t('dash.festivals')} icon={CalendarHeart} action={<Link to="/calendar" className="text-xs font-semibold text-brand-600 hover:text-brand-800">{t('common.viewAll')}</Link>} />
      <div className="space-y-1 p-2">
        {upcoming.map((f) => (
          <Link key={f.id} to={`/calendar?festival=${f.id}`} className="flex items-center gap-3 rounded-2xl p-2.5 transition hover:bg-slate-50">
            <div className={`flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br ${f.color} text-xl`}>{f.emoji}</div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-800">{tr(f.name)}</p>
              <p className="text-xs text-slate-500">{fmtDate(new Date(f.date).getTime(), lang, { weekday: 'short' })}</p>
            </div>
          </Link>
        ))}
      </div>
    </Card>
  )
}

export default function Dashboard() {
  const { user, institution } = useAuth()
  const { t } = useI18n()
  const { map: instMap } = useInstitutionMap()
  const { data: events } = useVisibleEvents(user)
  const { data: myRegs } = useCollection('registrations', [['userId', '==', user.id]])
  const { data: teams } = useCollection('teams', [['memberIds', 'array-contains', user.id]])
  const organiser = isOrgAdmin(user)
  const { data: instRegs } = useCollection('registrations', [['institutionId', '==', user.institutionId || '-']], { enabled: organiser })
  const { data: sub } = useCollection('subscriptions', [['institutionId', '==', user.institutionId || '-']], { enabled: organiser })

  const eventById = Object.fromEntries(events.map((e) => [e.id, e]))
  const regs = myRegs
    .filter((r) => r.status !== 'cancelled')
    .map((r) => ({ ...r, past: eventById[r.eventId] ? isPast(eventById[r.eventId]) : false }))
  const myEventIds = new Set(regs.filter((r) => !r.past).map((r) => r.eventId))
  const upcoming = events
    .filter((e) => !isPast(e) && e.status !== 'cancelled')
    .filter((e) => myEventIds.has(e.id) || e.institutionIds?.includes(user.institutionId))
    .slice(0, 6)
  const discover = events.filter((e) => !isPast(e) && e.status === 'published' && !myEventIds.has(e.id) && !e.institutionIds?.includes(user.institutionId)).slice(0, 3)

  return (
    <div>
      <Hero />

      {!user.institutionId && (
        <div className="mb-6">
          <Alert color="brand" icon={Building2} title={t(isAdmin(user) ? 'dash.adminNoInstTitle' : 'dash.noInstTitle')} className="mb-4">
            {t(isAdmin(user) ? 'dash.adminNoInstText' : 'dash.noInstText')}
          </Alert>
          <JoinOrRegister />
        </div>
      )}
      {institution?.status === 'pending' && (
        <Alert color="amber" icon={Clock} title={t('dash.instPendingTitle')} className="mb-6">{t('dash.instPendingText')}</Alert>
      )}

      <div className="mb-8">{isAdmin(user) ? <AdminStats /> : organiser ? <OrganiserStats events={events} regs={instRegs} sub={sub[0]} /> : <ParticipantStats regs={regs} teams={teams} />}</div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-8">
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-slate-900">{t('dash.upcoming')}</h2>
              <Link to="/events" className="text-sm font-semibold text-brand-600 hover:text-brand-800">{t('common.viewAll')}</Link>
            </div>
            {upcoming.length === 0 ? (
              <Card>
                <EmptyState icon={CalendarSearch} title={t('dash.noUpcoming')} description={t('dash.noUpcomingText')} action={<Button to="/events">{t('dash.explore')}</Button>} />
              </Card>
            ) : (
              <motion.div variants={stagger.container} initial="hidden" animate="show" className="grid grid-cols-1 gap-5 sm:grid-cols-2 2xl:grid-cols-3">
                {upcoming.map((e, i) => (
                  <EventCard key={e.id} event={e} instMap={instMap} index={i} />
                ))}
              </motion.div>
            )}
          </section>
          {discover.length > 0 && (
            <section>
              <h2 className="mb-1 text-xl font-extrabold text-slate-900">{t('dash.discover')}</h2>
              <p className="mb-4 text-sm text-slate-500">{t('dash.discoverText')}</p>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 2xl:grid-cols-3">
                {discover.map((e, i) => (
                  <EventCard key={e.id} event={e} instMap={instMap} index={i} />
                ))}
              </div>
            </section>
          )}
        </div>
        <div className="space-y-6">
          <ToDo />
          {organiser && user.institutionId && <UsageCard sub={sub[0]} institutionId={user.institutionId} />}
          <FestivalsCard />
        </div>
      </div>
    </div>
  )
}
