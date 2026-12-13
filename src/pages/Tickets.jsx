import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { QRCodeSVG } from 'qrcode.react'
import { Ticket, CalendarDays, MapPin, Award, MessageSquareHeart, CheckCircle2, Clock, Maximize2, ListTodo } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../i18n'
import { useCollection } from '../hooks/useData'
import { useInstitutionMap } from '../hooks/useEvents'
import { PageHeader, Card, Badge, Button, EmptyState, Tabs, Modal } from '../components/ui'
import { EventBanner, OrganiserLogos } from '../components/events/EventCard'
import { REG_STATUS_BADGE } from '../lib/constants'
import { isPast } from '../lib/api'
import { byCreated, sortTasks, statusOf } from '../lib/tasks'
import { TaskStatusBadge, DueBadge } from '../components/events/TaskList'
import { fmtDate, fmtTime, cn } from '../lib/utils'

function TicketCard({ reg, event, instMap, index, onExpand, tasks = [] }) {
  const { t, lang } = useI18n()
  const past = isPast(event)
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }}>
      <Card className="flex flex-col overflow-hidden sm:flex-row">
        <div className="relative sm:w-2/3">
          <EventBanner event={event} className="h-24" />
          <div className="space-y-2 p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge color={REG_STATUS_BADGE[reg.status]}>{t(`reg.status.${reg.status}`)}</Badge>
              {reg.checkInTime && <Badge color="teal" icon={CheckCircle2}>{t('tickets.attended')}</Badge>}
            </div>
            <Link to={`/events/${event.id}`} className="block text-lg font-bold text-slate-900 hover:text-brand-700">{event.title}</Link>
            <p className="flex items-center gap-2 text-sm text-slate-500"><CalendarDays className="size-4 text-brand-500" /> {fmtDate(event.startAt, lang, { weekday: 'short' })} · {fmtTime(event.startAt, lang)}</p>
            <p className="flex items-center gap-2 text-sm text-slate-500"><MapPin className="size-4 text-fuchsia-500" /> {event.venue}</p>
            <div className="flex items-center gap-2 pt-1">
              <OrganiserLogos event={event} instMap={instMap} />
            </div>
            {tasks.length > 0 && (
              <div className="mt-2 rounded-2xl bg-brand-50/60 p-3 ring-1 ring-brand-100">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-brand-700">
                  <ListTodo className="size-4" /> {t('task.mine')} · {tasks.filter((x) => statusOf(x) === 'done').length}/{tasks.length}
                </p>
                <ul className="space-y-1.5">
                  {sortTasks(tasks).map((task) => (
                    <li key={task.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-white px-3 py-2 ring-1 ring-slate-200">
                      <span className={cn('min-w-0 flex-1 break-words text-sm font-medium', statusOf(task) === 'done' ? 'text-slate-400 line-through' : 'text-slate-800')}>{task.title}</span>
                      {task.teamId && <Badge color="brand">{t('task.forTeam', { name: task.teamName })}</Badge>}
                      <DueBadge task={task} />
                      <TaskStatusBadge task={task} />
                    </li>
                  ))}
                </ul>
                <Button size="sm" variant="soft" icon={ListTodo} className="mt-2" to={`/events/${event.id}?tab=tasks`}>{t('task.openTasks')}</Button>
              </div>
            )}
            {past && reg.checkInTime && (
              <div className="flex flex-wrap gap-2 pt-2">
                <Button size="sm" variant="warm" icon={Award} to={`/certificate/${reg.id}`}>{t('res.getCert')}</Button>
                {!reg.feedbackGiven && <Button size="sm" variant="soft" icon={MessageSquareHeart} to={`/events/${event.id}?tab=feedback`}>{t('tickets.feedback')}</Button>}
              </div>
            )}
          </div>
        </div>
        {/* perforated divider */}
        <div className="relative hidden w-0 border-l-2 border-dashed border-slate-200 sm:block">
          <span className="absolute -left-3 -top-3 size-6 rounded-full bg-slate-50" />
          <span className="absolute -bottom-3 -left-3 size-6 rounded-full bg-slate-50" />
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-2 border-t-2 border-dashed border-slate-200 bg-gradient-to-br from-white to-brand-50/50 p-5 sm:border-t-0">
          {reg.status === 'approved' ? (
            <>
              <button onClick={() => onExpand(reg, event)} className="group relative rounded-2xl bg-white p-3 shadow-md ring-1 ring-slate-200 transition hover:scale-105" aria-label={t('tickets.enlarge')}>
                <QRCodeSVG value={reg.qr || `UE-${reg.id}`} size={120} level="M" fgColor="#3b0764" />
                <Maximize2 className="absolute right-1 top-1 size-3.5 text-slate-300 group-hover:text-brand-500" />
              </button>
              <p className="font-mono text-xs text-slate-400">{reg.qr}</p>
              <p className="text-center text-xs text-slate-500">{t('tickets.showQr')}</p>
            </>
          ) : (
            <div className="text-center text-sm text-slate-500">
              <Clock className="mx-auto mb-2 size-8 text-amber-400" />
              {t(`tickets.wait.${reg.status}`)}
            </div>
          )}
        </div>
      </Card>
    </motion.div>
  )
}

export default function Tickets() {
  const { user } = useAuth()
  const { t } = useI18n()
  const { map: instMap } = useInstitutionMap()
  const { data: regs } = useCollection('registrations', [['userId', '==', user.id]], { sort: (a, b) => b.createdAt - a.createdAt })
  const { data: events } = useCollection('events')
  // Tasks given to this person or to a team they are in
  const { data: ownTasks } = useCollection('tasks', [['assigneeId', '==', user.id]])
  const { data: teamTasks } = useCollection('tasks', [['teamMemberIds', 'array-contains', user.id]])
  const tasks = useMemo(() => {
    const seen = new Set()
    return [...ownTasks, ...teamTasks].filter((x) => !seen.has(x.id) && seen.add(x.id)).sort(byCreated)
  }, [ownTasks, teamTasks])
  const [tab, setTab] = useState('upcoming')
  const [big, setBig] = useState(null)
  const evMap = Object.fromEntries(events.map((e) => [e.id, e]))
  const rows = regs.filter((r) => r.status !== 'cancelled' && evMap[r.eventId])
  const upcoming = rows.filter((r) => !isPast(evMap[r.eventId])).sort((a, b) => evMap[a.eventId].startAt - evMap[b.eventId].startAt)
  const past = rows.filter((r) => isPast(evMap[r.eventId]))
  const list = tab === 'upcoming' ? upcoming : past

  return (
    <div>
      <PageHeader icon={Ticket} title={t('tickets.title')} subtitle={t('tickets.subtitle')} />
      <Tabs
        className="mb-6"
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'upcoming', label: t('events.upcoming'), count: upcoming.length },
          { id: 'past', label: t('events.past'), count: past.length },
        ]}
      />
      {list.length === 0 ? (
        <Card>
          <EmptyState icon={Ticket} title={t('tickets.none')} description={t('tickets.noneText')} action={<Button to="/events">{t('dash.explore')}</Button>} />
        </Card>
      ) : (
        <div className="space-y-5">
          {list.map((r, i) => (
            <TicketCard key={r.id} reg={r} event={evMap[r.eventId]} instMap={instMap} index={i} onExpand={(reg, event) => setBig({ reg, event })} tasks={tasks.filter((x) => x.eventId === r.eventId)} />
          ))}
        </div>
      )}
      <Modal open={!!big} onClose={() => setBig(null)} title={big?.event.title} size="sm">
        {big && (
          <div className="flex flex-col items-center gap-3 py-4">
            <div className="rounded-3xl bg-white p-5 shadow-xl ring-1 ring-slate-200">
              <QRCodeSVG value={big.reg.qr || `UE-${big.reg.id}`} size={240} level="M" fgColor="#3b0764" />
            </div>
            <p className="text-lg font-bold text-slate-900">{user.name}</p>
            <p className="font-mono text-sm text-slate-500">{big.reg.qr}</p>
          </div>
        )}
      </Modal>
    </div>
  )
}
