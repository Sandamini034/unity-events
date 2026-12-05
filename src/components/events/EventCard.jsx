import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CalendarDays, MapPin, Users, Handshake, XCircle, CheckCircle2 } from 'lucide-react'
import { Badge, InstitutionLogo } from '../ui'
import { useI18n } from '../../i18n'
import { BANNERS, EVENT_TYPES } from '../../lib/constants'
import { cn, fmtDate, fmtTime } from '../../lib/utils'
import { isPast } from '../../lib/api'

export function EventBanner({ event, className, children, tall }) {
  const type = EVENT_TYPES[event.type] || EVENT_TYPES.celebration
  return (
    <div className={cn('relative overflow-hidden bg-gradient-to-br', BANNERS[event.banner] || type.color, tall ? 'h-56 sm:h-72' : 'h-32', className)}>
      {event.bannerUrl ? (
        <img src={event.bannerUrl} alt="" className="absolute inset-0 size-full object-cover" />
      ) : (
        <>
          <div className="absolute -right-8 -top-10 size-40 rounded-full bg-white/15" />
          <div className="absolute -bottom-12 left-6 size-32 rounded-full bg-white/10" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,.25),transparent_45%)]" />
          <span className={cn('absolute right-5 drop-shadow-lg', tall ? 'bottom-6 text-7xl sm:text-8xl' : 'bottom-3 text-5xl')} aria-hidden="true">
            {event.bannerEmoji || type.emoji}
          </span>
        </>
      )}
      {children}
    </div>
  )
}

export function StatusBadge({ event }) {
  const { t } = useI18n()
  if (event.status === 'cancelled') return <Badge color="red" icon={XCircle}>{t('event.status.cancelled')}</Badge>
  if (event.status === 'completed' || isPast(event)) return <Badge color="slate" icon={CheckCircle2}>{t('event.status.completed')}</Badge>
  if (event.deadline && event.deadline < Date.now()) return <Badge color="amber">{t('event.status.closed')}</Badge>
  return <Badge color="green">{t('event.status.open')}</Badge>
}

export function OrganiserLogos({ event, instMap, size = 'sm' }) {
  return (
    <div className="flex -space-x-2">
      {event.institutionIds?.map((id) => (
        <InstitutionLogo key={id} inst={instMap[id]} size={size} className="ring-2 ring-white" />
      ))}
    </div>
  )
}

export default function EventCard({ event, instMap = {}, regCount, index = 0 }) {
  const { t, lang } = useI18n()
  const type = EVENT_TYPES[event.type] || EVENT_TYPES.celebration
  const joint = event.coOrganiserIds?.length > 0
  return (
    <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index * 0.05, 0.4) }} whileHover={{ y: -6 }} className="h-full">
      <Link to={`/events/${event.id}`} className="card group flex h-full flex-col overflow-hidden transition-shadow duration-300 hover:shadow-xl hover:shadow-brand-100/70">
        <EventBanner event={event} className="transition-transform duration-500 group-hover:scale-[1.03]">
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            <Badge color={type.badge} icon={type.icon} className="bg-white/90 backdrop-blur">{t(`eventType.${event.type}`)}</Badge>
            {joint && (
              <Badge color="brand" icon={Handshake} className="bg-white/90 backdrop-blur">{t('event.joint')}</Badge>
            )}
          </div>
        </EventBanner>
        <div className="flex flex-1 flex-col p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <StatusBadge event={event} />
            <OrganiserLogos event={event} instMap={instMap} />
          </div>
          <h3 className="line-clamp-2 font-bold text-slate-900 transition-colors group-hover:text-brand-700">{event.title}</h3>
          <div className="mt-2 space-y-1.5 text-sm text-slate-500">
            <p className="flex items-center gap-2">
              <CalendarDays className="size-4 shrink-0 text-brand-500" />
              {fmtDate(event.startAt, lang, { weekday: 'short' })} · {fmtTime(event.startAt, lang)}
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="size-4 shrink-0 text-fuchsia-500" />
              <span className="truncate">{event.venue}</span>
            </p>
          </div>
          <div className="mt-auto flex items-center justify-between pt-4 text-xs text-slate-500">
            <span className="truncate font-medium">{event.institutionIds?.map((id) => instMap[id]?.name).filter(Boolean).join(' · ')}</span>
            {regCount !== undefined && (
              <span className="flex shrink-0 items-center gap-1 font-semibold text-slate-600">
                <Users className="size-3.5" />
                {regCount}
                {event.limit ? `/${event.limit}` : ''}
              </span>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  )
}
