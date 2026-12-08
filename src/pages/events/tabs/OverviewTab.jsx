import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CalendarDays, Clock, MapPin, Users, Accessibility, BookOpen, Shirt, Utensils, Sparkles, HeartHandshake, ExternalLink, Hourglass, Check, ListTodo } from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import { useI18n } from '../../../i18n'
import { useToast } from '../../../components/ui/Toast'
import { useCollection } from '../../../hooks/useData'
import { Card, CardHeader, ProgressBar, Button, Select, Badge, AvatarStack } from '../../../components/ui'
import { volunteer } from '../../../lib/api'
import { byCreated } from '../../../lib/tasks'
import { MyTaskList } from '../../../components/events/TaskList'
import { festivalById } from '../../../lib/festivals'
import { fmtDate, fmtTime } from '../../../lib/utils'

function Row({ icon: Icon, label, children }) {
  return (
    <div className="flex gap-3">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
        <Icon className="size-5" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
        <div className="text-sm font-semibold text-slate-800">{children}</div>
      </div>
    </div>
  )
}

function Volunteers({ event }) {
  const { user } = useAuth()
  const { t } = useI18n()
  const toast = useToast()
  const { data } = useCollection('volunteers', [['eventId', '==', event.id]])
  const [role, setRole] = useState(event.volunteerRoles?.[0] || '')
  const mine = data.find((v) => v.userId === user?.id)
  return (
    <Card className="overflow-hidden">
      <div className="bg-gradient-to-br from-teal-400 to-emerald-500 p-5 text-white">
        <HeartHandshake className="mb-2 size-7" />
        <p className="text-lg font-extrabold">{t('ov.volunteerTitle')}</p>
        <p className="text-sm text-white/90">{t('ov.volunteerText')}</p>
      </div>
      <div className="space-y-3 p-5">
        <div className="flex flex-wrap gap-1.5">
          {event.volunteerRoles?.map((r) => (
            <Badge key={r} color="teal">{r}</Badge>
          ))}
        </div>
        {data.length > 0 && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <AvatarStack names={data.map((v) => v.userName)} /> {t('ov.volunteersSigned', { n: data.length })}
          </div>
        )}
        {user?.approved && user.institutionId ? (
          mine ? (
            <p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">
              <Check className="size-4" /> {t('ov.youVolunteer', { role: mine.role })}
            </p>
          ) : (
            <div className="flex gap-2">
              <Select value={role} onChange={(e) => setRole(e.target.value)} aria-label={t('ov.role')}>
                {event.volunteerRoles?.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </Select>
              <Button
                variant="success"
                onClick={async () => {
                  await volunteer(user, event, role)
                  toast(t('ov.thanksVolunteer'))
                }}
              >
                {t('ov.signUp')}
              </Button>
            </div>
          )
        ) : (
          <p className="text-xs text-slate-500">{t('ov.loginVolunteer')}</p>
        )}
      </div>
    </Card>
  )
}

// Tasks the organisers gave to the signed-in participant for this event
function MyTasks({ event, user }) {
  const { t } = useI18n()
  const { data: tasks } = useCollection('tasks', [['eventId', '==', event.id], ['assigneeId', '==', user.id]], { sort: byCreated })
  if (!tasks.length) return null
  const done = tasks.filter((x) => x.done).length
  return (
    <Card className="overflow-hidden ring-2 ring-brand-200">
      <CardHeader title={t('task.mine')} subtitle={t('task.mineSub')} icon={ListTodo} action={<Badge color="brand">{done}/{tasks.length}</Badge>} />
      <div className="p-5">
        <MyTaskList tasks={tasks} />
      </div>
    </Card>
  )
}

export default function OverviewTab({ event, approvedCount, instMap }) {
  const { user } = useAuth()
  const { t, tr, lang } = useI18n()
  const festival = festivalById[event.festivalId]
  const guide = event.guide
  const spotsLeft = event.limit ? Math.max(0, event.limit - approvedCount) : null

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        {user && <MyTasks event={event} user={user} />}
        <Card className="p-6">
          <h2 className="mb-3 text-lg font-extrabold text-slate-900">{t('ov.about')}</h2>
          <p className="whitespace-pre-line leading-relaxed text-slate-600">{event.description}</p>
        </Card>

        {event.schedule?.length > 0 && (
          <Card>
            <CardHeader title={t('ov.schedule')} icon={Clock} />
            <ol className="relative space-y-0 p-5">
              {event.schedule.map((s, i) => (
                <motion.li key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="relative flex gap-4 pb-5 last:pb-0">
                  {i < event.schedule.length - 1 && <span className="absolute left-[27px] top-9 h-full w-0.5 bg-gradient-to-b from-brand-200 to-fuchsia-100" />}
                  <span className="relative z-10 flex h-9 w-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-fuchsia-500 text-xs font-bold text-white shadow-md">{s.time}</span>
                  <p className="pt-1.5 font-semibold text-slate-800">{s.title}</p>
                </motion.li>
              ))}
            </ol>
          </Card>
        )}

        {guide?.about && (
          <Card className="overflow-hidden">
            <div className={`relative bg-gradient-to-br ${festival?.color || 'from-amber-400 to-orange-500'} p-6 text-white`}>
              <span className="absolute right-5 top-4 text-5xl opacity-90">{festival?.emoji || '🎉'}</span>
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white/85">
                <BookOpen className="size-4" /> {t('guide.title')}
              </p>
              <p className="mt-1 text-2xl font-extrabold">{festival ? tr(festival.name) : event.title}</p>
              <p className="mt-2 max-w-xl text-sm text-white/90">{guide.about}</p>
            </div>
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
              {[
                { k: 'wear', icon: Shirt, color: 'from-sky-400 to-indigo-500' },
                { k: 'customs', icon: Sparkles, color: 'from-fuchsia-400 to-pink-500' },
                { k: 'food', icon: Utensils, color: 'from-emerald-400 to-teal-500' },
              ].map(({ k, icon: Icon, color }) =>
                guide[k] ? (
                  <div key={k} className="rounded-2xl bg-slate-50 p-4">
                    <div className={`mb-2 flex size-9 items-center justify-center rounded-xl bg-gradient-to-br ${color} text-white`}>
                      <Icon className="size-4" />
                    </div>
                    <p className="text-sm font-bold text-slate-800">{t(`guide.${k}`)}</p>
                    <p className="mt-1 text-sm text-slate-600">{guide[k]}</p>
                  </div>
                ) : null,
              )}
            </div>
            {festival && (
              <div className="border-t border-slate-100 px-5 py-3 text-right">
                <Link to={`/calendar?festival=${festival.id}`} className="text-sm font-semibold text-brand-600 hover:text-brand-800">{t('guide.learnMore')}</Link>
              </div>
            )}
          </Card>
        )}
      </div>

      <div className="space-y-6">
        <Card className="space-y-5 p-5">
          <Row icon={CalendarDays} label={t('ov.date')}>
            {fmtDate(event.startAt, lang, { weekday: 'long' })}
            {event.endAt && new Date(event.endAt).toDateString() !== new Date(event.startAt).toDateString() && ` – ${fmtDate(event.endAt, lang)}`}
          </Row>
          <Row icon={Clock} label={t('ov.time')}>
            {fmtTime(event.startAt, lang)}
            {event.endAt && ` – ${fmtTime(event.endAt, lang)}`}
          </Row>
          <Row icon={MapPin} label={t('ov.venue')}>
            {event.venue}
            {event.mapUrl && (
              <a href={event.mapUrl} target="_blank" rel="noreferrer" className="mt-1 flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-800">
                {t('ov.openMap')} <ExternalLink className="size-3" />
              </a>
            )}
          </Row>
          {event.deadline && (
            <Row icon={Hourglass} label={t('ov.deadline')}>
              {fmtDate(event.deadline, lang)} · {fmtTime(event.deadline, lang)}
            </Row>
          )}
          <Row icon={Users} label={t('ov.capacity')}>
            {event.limit ? (
              <>
                <span>{t('ov.registered', { n: approvedCount, limit: event.limit })}</span>
                <ProgressBar value={approvedCount} max={event.limit} className="mt-2" label={t('ov.capacity')} />
                <span className="mt-1 block text-xs font-medium text-slate-500">{spotsLeft > 0 ? t('ov.spotsLeft', { n: spotsLeft }) : t('ov.full')}</span>
              </>
            ) : (
              t('ov.noLimit')
            )}
          </Row>
          <div className="flex flex-wrap gap-1.5 pt-1">
            <Badge color="slate">{t(`audience.${event.audience}`)}</Badge>
            <Badge color="slate">{t(`regMode.${event.registrationMode}`)}</Badge>
            {event.autoApprove && <Badge color="green">{t('ov.instant')}</Badge>}
          </div>
        </Card>

        {event.accessibility && (
          <Card className="p-5">
            <p className="mb-2 flex items-center gap-2 font-bold text-slate-900">
              <Accessibility className="size-5 text-sky-600" /> {t('ov.accessibility')}
            </p>
            <p className="text-sm text-slate-600">{event.accessibility}</p>
          </Card>
        )}

        {event.volunteersNeeded && <Volunteers event={event} instMap={instMap} />}
      </div>
    </div>
  )
}
