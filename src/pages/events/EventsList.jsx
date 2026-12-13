import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, CalendarSearch, PlusCircle, Handshake, LayoutGrid } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useI18n } from '../../i18n'
import { useVisibleEvents, useInstitutionMap } from '../../hooks/useEvents'
import { Button, Input, PageHeader, Select, EmptyState, Card, Skeleton } from '../../components/ui'
import EventCard from '../../components/events/EventCard'
import { EVENT_TYPES, DISTRICTS } from '../../lib/constants'
import { isPast } from '../../lib/api'
import { canCreateEvents } from '../../lib/roles'
import { cn } from '../../lib/utils'

export default function EventsList() {
  const { user } = useAuth()
  const { t } = useI18n()
  const { data: events, loading } = useVisibleEvents(user)
  const { map: instMap } = useInstitutionMap()
  const [q, setQ] = useState('')
  const [type, setType] = useState('all')
  const [when, setWhen] = useState('upcoming')
  const [district, setDistrict] = useState('')
  const [jointOnly, setJointOnly] = useState(false)
  const [mineOnly, setMineOnly] = useState(false)

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    return events
      .filter((e) => (when === 'upcoming' ? !isPast(e) : when === 'past' ? isPast(e) : true))
      .filter((e) => type === 'all' || e.type === type)
      .filter((e) => !jointOnly || e.coOrganiserIds?.length)
      .filter((e) => !mineOnly || e.institutionIds?.includes(user.institutionId))
      .filter((e) => !district || e.institutionIds?.some((id) => instMap[id]?.district === district))
      .filter((e) => !query || `${e.title} ${e.venue} ${e.description}`.toLowerCase().includes(query))
      .sort((a, b) => (when === 'past' ? b.startAt - a.startAt : a.startAt - b.startAt))
  }, [events, q, type, when, jointOnly, mineOnly, district, instMap, user.institutionId])

  const chip = (active) =>
    cn('flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition', active ? 'bg-slate-900 text-white shadow-md' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-brand-300')

  return (
    <div>
      <PageHeader
        icon={CalendarSearch}
        title={t('events.title')}
        subtitle={t('events.subtitle')}
        actions={canCreateEvents(user) && <Button to="/events/new" icon={PlusCircle}>{t('nav.createEvent')}</Button>}
      />

      <Card className="mb-6 p-4">
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="flex-1">
            <Input icon={Search} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('events.search')} aria-label={t('events.search')} />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:flex">
            <Select value={when} onChange={(e) => setWhen(e.target.value)} aria-label={t('events.when')}>
              <option value="upcoming">{t('events.upcoming')}</option>
              <option value="past">{t('events.past')}</option>
              <option value="all">{t('events.all')}</option>
            </Select>
            <Select value={district} onChange={(e) => setDistrict(e.target.value)} aria-label={t('inst.district')}>
              <option value="">{t('events.allDistricts')}</option>
              {DISTRICTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </Select>
          </div>
        </div>
        <div className="scrollbar-thin mt-4 flex gap-2 overflow-x-auto pb-1">
          <button className={chip(type === 'all')} onClick={() => setType('all')}>
            <LayoutGrid className="size-4" /> {t('events.allTypes')}
          </button>
          {Object.entries(EVENT_TYPES).map(([k, v]) => (
            <button key={k} className={chip(type === k)} onClick={() => setType(k)}>
              <v.icon className="size-4" /> {t(`eventType.${k}`)}
            </button>
          ))}
          <span className="mx-1 w-px shrink-0 bg-slate-200" />
          <button className={chip(jointOnly)} onClick={() => setJointOnly((v) => !v)}>
            <Handshake className="size-4" /> {t('events.jointOnly')}
          </button>
          {user.institutionId && (
            <button className={chip(mineOnly)} onClick={() => setMineOnly((v) => !v)}>
              {t('events.mineOnly')}
            </button>
          )}
        </div>
      </Card>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Card key={i} className="overflow-hidden">
              <Skeleton className="h-32 rounded-none" />
              <div className="space-y-2 p-4">
                <Skeleton className="w-24" />
                <Skeleton className="h-5" />
                <Skeleton className="w-2/3" />
              </div>
            </Card>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState icon={CalendarSearch} title={t('events.none')} description={t('events.noneText')} />
        </Card>
      ) : (
        <motion.div layout className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence>
            {filtered.map((e, i) => (
              <EventCard key={e.id} event={e} instMap={instMap} index={i} />
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  )
}
