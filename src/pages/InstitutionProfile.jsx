import { useParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { MapPin, Handshake, CalendarDays, Building2, Mail, Settings2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../i18n'
import { useDoc, useCollection } from '../hooks/useData'
import { useInstitutionMap } from '../hooks/useEvents'
import { Card, CardHeader, Badge, PageLoader, EmptyState, InstitutionLogo, Button, StatCard } from '../components/ui'
import EventCard from '../components/events/EventCard'
import { INSTITUTION_TYPES } from '../lib/constants'
import { canSeeEvent, isPast } from '../lib/api'
import { isOrgAdmin } from '../lib/roles'

export default function InstitutionProfile() {
  const { id } = useParams()
  const { user } = useAuth()
  const { t } = useI18n()
  const { data: inst, loading } = useDoc('institutions', id)
  const { map: instMap } = useInstitutionMap()
  // Guests may only read public events, so for them ask for those and pick this institution's here
  const { data: linked } = useCollection('events', [['institutionIds', 'array-contains', id]], { enabled: !!user })
  const { data: publicEvents } = useCollection('events', [['audience', '==', 'public']], { enabled: !user })
  const events = user ? linked : publicEvents.filter((e) => e.institutionIds?.includes(id))
  if (loading) return <PageLoader />
  if (!inst || (inst.status !== 'approved' && user?.role !== 'admin' && user?.institutionId !== id)) return <Card><EmptyState icon={Building2} title={t('dir.notFound')} /></Card>

  const visible = events.filter((e) => canSeeEvent(e, user) && e.status !== 'cancelled')
  const past = visible.filter(isPast).sort((a, b) => b.startAt - a.startAt)
  const upcoming = visible.filter((e) => !isPast(e)).sort((a, b) => a.startAt - b.startAt)
  // Partnership history: who has this institution organised events with? (F4)
  const partners = {}
  for (const e of events) {
    if (!e.coOrganiserIds?.length) continue
    for (const pid of e.institutionIds) if (pid !== id) partners[pid] = (partners[pid] || 0) + 1
  }
  const Icon = INSTITUTION_TYPES[inst.type]?.icon || Building2

  return (
    <div>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card mb-6 overflow-hidden">
        <div className={`relative h-36 bg-gradient-to-br ${inst.color} sm:h-44`}>
          <div className="absolute -right-10 -top-10 size-56 animate-float rounded-full bg-white/15" />
          <div className="absolute bottom-0 left-1/3 size-32 animate-float-slow rounded-full bg-white/10" />
        </div>
        {/* Only the logo overlaps the banner, so the name is never hidden behind it */}
        <div className="relative flex flex-col gap-4 px-6 pb-6 pt-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <InstitutionLogo inst={inst} size="xl" className="-mt-16 ring-4 ring-white" />
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">{inst.name}</h1>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500">
                <Badge color="brand" icon={Icon}>{t(`instType.${inst.type}`)}</Badge>
                <span className="flex items-center gap-1"><MapPin className="size-4" /> {inst.district}</span>
                {inst.status !== 'approved' && <Badge color="amber">{t(`instStatus.${inst.status}`)}</Badge>}
              </div>
            </div>
          </div>
          {user?.institutionId === id && isOrgAdmin(user) && <Button variant="secondary" icon={Settings2} to="/manage">{t('nav.manage')}</Button>}
        </div>
        {inst.description && <p className="border-t border-slate-100 px-6 py-4 text-slate-600">{inst.description}</p>}
      </motion.div>

      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={CalendarDays} label={t('prof.events')} value={events.length} />
        <StatCard icon={Handshake} label={t('prof.joint')} value={events.filter((e) => e.coOrganiserIds?.length).length} color="from-teal-400 to-emerald-500" delay={0.05} />
        <StatCard icon={Building2} label={t('prof.partners')} value={Object.keys(partners).length} color="from-orange-400 to-pink-500" delay={0.1} />
        <StatCard icon={CalendarDays} label={t('prof.upcoming')} value={upcoming.length} color="from-sky-500 to-indigo-500" delay={0.15} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_320px]">
        <div className="space-y-8">
          {upcoming.length > 0 && (
            <section>
              <h2 className="mb-4 text-xl font-extrabold text-slate-900">{t('prof.upcoming')}</h2>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {upcoming.map((e, i) => <EventCard key={e.id} event={e} instMap={instMap} index={i} />)}
              </div>
            </section>
          )}
          <section>
            <h2 className="mb-4 text-xl font-extrabold text-slate-900">{t('prof.past')}</h2>
            {past.length === 0 ? (
              <Card><EmptyState icon={CalendarDays} title={t('prof.noPast')} /></Card>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {past.map((e, i) => <EventCard key={e.id} event={e} instMap={instMap} index={i} />)}
              </div>
            )}
          </section>
        </div>
        <div className="space-y-6">
          <Card>
            <CardHeader title={t('prof.partnerships')} subtitle={t('prof.partnershipsSub')} icon={Handshake} />
            <div className="p-3">
              {Object.keys(partners).length === 0 ? (
                <p className="p-3 text-sm text-slate-500">{t('prof.noPartners')}</p>
              ) : (
                Object.entries(partners).map(([pid, n]) => (
                  <Link key={pid} to={`/institutions/${pid}`} className="flex items-center gap-3 rounded-2xl p-2.5 transition hover:bg-slate-50">
                    <InstitutionLogo inst={instMap[pid]} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-slate-800">{instMap[pid]?.name}</span>
                      <span className="block text-xs text-slate-500">{instMap[pid]?.district}</span>
                    </span>
                    <Badge color="brand">{t('prof.together', { n })}</Badge>
                  </Link>
                ))
              )}
            </div>
          </Card>
          {inst.contactName && (
            <Card className="p-5">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">{t('prof.contact')}</p>
              <p className="font-semibold text-slate-800">{inst.contactName}</p>
              {user && inst.contactEmail && (
                <a href={`mailto:${inst.contactEmail}`} className="mt-1 flex items-center gap-1.5 text-sm text-brand-600 hover:text-brand-800">
                  <Mail className="size-4" /> {inst.contactEmail}
                </a>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
