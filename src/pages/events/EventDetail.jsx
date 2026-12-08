import { useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { celebrate } from '../../lib/celebrate'
import {
  Info,
  Megaphone,
  MessagesSquare,
  Users,
  Trophy,
  ClipboardList,
  ScanLine,
  Handshake,
  Medal,
  MessageSquareHeart,
  Pencil,
  Copy,
  Ban,
  CheckCircle2,
  Ticket,
  LogIn,
  Lock,
  ArrowLeft,
  Share2,
  ListTodo,
  KeyRound,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useI18n } from '../../i18n'
import { useToast } from '../../components/ui/Toast'
import { useDoc, useCollection } from '../../hooks/useData'
import { useInstitutionMap } from '../../hooks/useEvents'
import { Button, Badge, Tabs, PageLoader, EmptyState, Card, Modal, Textarea, InstitutionLogo } from '../../components/ui'
import { EventBanner, StatusBadge } from '../../components/events/EventCard'
import { canSeeEvent, eventRole, isAdmin, isEventOrganiser, isPast, cancelEvent, completeEvent, cancelRegistration, canManageTasks } from '../../lib/api'
import { statusOf } from '../../lib/tasks'
import { EVENT_TYPES, REG_STATUS_BADGE } from '../../lib/constants'
import { fmtDate, fmtTime } from '../../lib/utils'
import { errorText } from '../../lib/errors'
import OverviewTab from './tabs/OverviewTab'
import AnnouncementsTab from './tabs/AnnouncementsTab'
import ChatTab from './tabs/ChatTab'
import TeamsTab from './tabs/TeamsTab'
import ChallengesTab from './tabs/ChallengesTab'
import ParticipantsTab from './tabs/ParticipantsTab'
import CheckInTab from './tabs/CheckInTab'
import PlanningTab from './tabs/PlanningTab'
import TasksTab from './tabs/TasksTab'
import ResultsTab from './tabs/ResultsTab'
import FeedbackTab from './tabs/FeedbackTab'
import RegisterModal from './RegisterModal'

export default function EventDetail() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const { user } = useAuth()
  const { t, lang } = useI18n()
  const toast = useToast()
  const navigate = useNavigate()
  const { data: event, loading } = useDoc('events', id)
  const { map: instMap } = useInstitutionMap()
  const { data: regs } = useCollection('registrations', [['eventId', '==', id]], { enabled: !!user })
  const { data: teams } = useCollection('teams', [['eventId', '==', id]], { enabled: !!user })
  // Tasks given to the signed-in person (the rules only let them read their own)
  const { data: myTasks } = useCollection('tasks', [['eventId', '==', id], ['assigneeId', '==', user?.id || '']], { enabled: !!user })
  const [registering, setRegistering] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelReason, setCancelReason] = useState('')

  const role = eventRole(event, user)
  const organiser = isEventOrganiser(event, user)
  const myReg = useMemo(() => regs.find((r) => r.userId === user?.id && r.status !== 'cancelled'), [regs, user])
  const myTeam = teams.find((tm) => tm.memberIds.includes(user?.id))
  const approvedCount = regs.filter((r) => r.status === 'approved').length

  if (loading) return <PageLoader />
  if (!event) return <EmptyState icon={Info} title={t('event.notFound')} action={<Button to="/events">{t('common.back')}</Button>} />
  if (!canSeeEvent(event, user))
    return (
      <Card className="mx-auto max-w-lg">
        <EmptyState
          icon={Lock}
          title={t('event.private')}
          description={user ? t('event.privateText') : t('event.loginToSee')}
          action={!user && <Button to={`/login?next=/events/${id}`} icon={LogIn}>{t('auth.login')}</Button>}
        />
      </Card>
    )

  const type = EVENT_TYPES[event.type] || EVENT_TYPES.celebration
  const past = isPast(event)
  const showTeams = organiser || (event.teamsPublished && teams.length > 0)
  const showChallenges = organiser || event.challenges?.length > 0
  const canChat = organiser || myReg?.status === 'approved'
  const manageTasks = canManageTasks(event, user)
  const memberOrganiser = manageTasks && !organiser
  const myOpenTasks = myTasks.filter((x) => statusOf(x) !== 'done').length

  const tabs = [
    { id: 'overview', label: t('event.tab.overview'), icon: Info },
    { id: 'announcements', label: t('event.tab.announcements'), icon: Megaphone },
    user && canChat && { id: 'chat', label: t('event.tab.chat'), icon: MessagesSquare },
    user && showTeams && { id: 'teams', label: t('event.tab.teams'), icon: Users, count: teams.length },
    user && showChallenges && { id: 'challenges', label: t('event.tab.challenges'), icon: Trophy },
    user && (manageTasks || myReg?.status === 'approved' || myTasks.length > 0) && { id: 'tasks', label: t('event.tab.tasks'), icon: ListTodo, count: myOpenTasks },
    organiser && { id: 'participants', label: t('event.tab.participants'), icon: ClipboardList, count: regs.filter((r) => r.status === 'pending').length },
    organiser && { id: 'checkin', label: t('event.tab.checkin'), icon: ScanLine },
    organiser && { id: 'planning', label: t('event.tab.planning'), icon: Handshake },
    { id: 'results', label: t('event.tab.results'), icon: Medal },
    user && (organiser || (myReg?.checkInTime && past)) && { id: 'feedback', label: t('event.tab.feedback'), icon: MessageSquareHeart },
  ].filter(Boolean)
  const tab = tabs.some((x) => x.id === params.get('tab')) ? params.get('tab') : 'overview'
  const setTab = (v) => setParams(v === 'overview' ? {} : { tab: v }, { replace: true })

  const deadlinePassed = event.deadline && event.deadline < Date.now()
  // Admins organise every event, but can still sign up for events their own institution is not running
  const runsIt = isAdmin(user) ? event.institutionIds?.includes(user.institutionId) : organiser
  const canRegister = user && !myReg && !runsIt && event.status === 'published' && !past && !deadlinePassed && user.institutionId

  const share = async () => {
    const url = `${window.location.origin}/events/${event.id}`
    try {
      if (navigator.share) await navigator.share({ title: event.title, url })
      else {
        await navigator.clipboard.writeText(url)
        toast(t('event.linkCopied'))
      }
    } catch {
      /* cancelled */
    }
  }

  const tabProps = { event, regs, teams, instMap, role, organiser, myReg, myTeam, myTasks, setTab }

  return (
    <div>
      <button onClick={() => navigate(-1)} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-brand-700">
        <ArrowLeft className="size-4" /> {t('common.back')}
      </button>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card mb-6 overflow-hidden">
        <EventBanner event={event} tall>
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
            <div className="mb-2 flex flex-wrap gap-2">
              <Badge color={type.badge} icon={type.icon} className="bg-white/90">{t(`eventType.${event.type}`)}</Badge>
              <StatusBadge event={event} />
              {event.coOrganiserIds?.length > 0 && <Badge color="brand" icon={Handshake} className="bg-white/90">{t('event.joint')}</Badge>}
            </div>
            <h1 className="max-w-3xl text-2xl font-extrabold text-white drop-shadow sm:text-4xl">{event.title}</h1>
            <p className="mt-1 text-sm font-medium text-white/90">
              {fmtDate(event.startAt, lang, { weekday: 'long' })} · {fmtTime(event.startAt, lang)} · {event.venue}
            </p>
          </div>
        </EventBanner>

        <div className="flex flex-col gap-4 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          {/* Organisers are shown equally, whatever their size (F4) */}
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">{event.coOrganiserIds?.length ? t('event.organisedTogether') : t('event.organisedBy')}</p>
            <div className="flex flex-wrap gap-3">
              {event.institutionIds?.map((iid) => (
                <Link key={iid} to={`/institutions/${iid}`} className="flex items-center gap-2.5 rounded-2xl bg-slate-50 py-1.5 pl-1.5 pr-4 ring-1 ring-slate-200 transition hover:ring-brand-300">
                  <InstitutionLogo inst={instMap[iid]} size="sm" />
                  <div>
                    <p className="text-sm font-bold text-slate-800">{instMap[iid]?.name}</p>
                    <p className="text-[11px] text-slate-500">{instMap[iid]?.district}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" size="sm" icon={Share2} onClick={share}>{t('event.share')}</Button>
            {role === 'lead' || role === 'admin' ? (
              <>
                <Button variant="secondary" size="sm" icon={Pencil} to={`/events/${event.id}/edit`}>{t('common.edit')}</Button>
                <Button variant="secondary" size="sm" icon={Copy} to={`/events/new?copy=${event.id}`}>{t('event.duplicate')}</Button>
                {event.status === 'published' && past && (
                  <Button variant="success" size="sm" icon={CheckCircle2} onClick={async () => { await completeEvent(event); toast(t('event.completedToast')) }}>{t('event.markCompleted')}</Button>
                )}
                {event.status === 'published' && !past && (
                  <Button variant="ghost" size="sm" icon={Ban} className="text-rose-600 hover:bg-rose-50" onClick={() => setCancelOpen(true)}>{t('event.cancel')}</Button>
                )}
              </>
            ) : role === 'co' ? (
              <Badge color="brand" icon={Handshake}>{t('event.youCoOrganise')}</Badge>
            ) : memberOrganiser ? (
              <Badge color="brand" icon={KeyRound}>{t('task.youHaveAccess')}</Badge>
            ) : null}

            {!user && event.status === 'published' && !past && (
              <Button icon={LogIn} to={`/login?next=/events/${event.id}`}>{t('event.loginToRegister')}</Button>
            )}
            {canRegister && (
              <Button icon={Ticket} onClick={() => setRegistering(true)}>{t('event.register')}</Button>
            )}
            {user && !user.institutionId && !organiser && !past && <Badge color="amber">{t('event.joinInstFirst')}</Badge>}
            {myReg && (
              <div className="flex items-center gap-2">
                <Badge color={REG_STATUS_BADGE[myReg.status]} icon={Ticket}>{t(`reg.status.${myReg.status}`)}</Badge>
                {myReg.status === 'approved' && <Button size="sm" variant="soft" to="/tickets">{t('event.viewTicket')}</Button>}
                {!past && !myReg.checkInTime && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={async () => {
                      await cancelRegistration(myReg, event)
                      toast(t('event.regCancelled'))
                    }}
                  >
                    {t('event.cancelReg')}
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {event.status === 'cancelled' && (
        <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800">
          <p className="font-bold">{t('event.cancelledBanner')}</p>
          {event.cancelReason && <p className="mt-1">{event.cancelReason}</p>}
        </div>
      )}

      <Tabs tabs={tabs} value={tab} onChange={setTab} className="mb-6" />

      <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
        {tab === 'overview' && <OverviewTab {...tabProps} approvedCount={approvedCount} />}
        {tab === 'announcements' && <AnnouncementsTab {...tabProps} />}
        {tab === 'chat' && <ChatTab {...tabProps} />}
        {tab === 'teams' && <TeamsTab {...tabProps} />}
        {tab === 'challenges' && <ChallengesTab {...tabProps} />}
        {tab === 'participants' && <ParticipantsTab {...tabProps} />}
        {tab === 'checkin' && <CheckInTab {...tabProps} />}
        {tab === 'tasks' && <TasksTab {...tabProps} />}
        {tab === 'planning' && <PlanningTab {...tabProps} />}
        {tab === 'results' && <ResultsTab {...tabProps} />}
        {tab === 'feedback' && <FeedbackTab {...tabProps} />}
      </motion.div>

      {/* Guests can view a public event, but only signed-in people can register */}
      {user && <RegisterModal
        open={registering}
        onClose={() => setRegistering(false)}
        event={event}
        onDone={(status) => {
          setRegistering(false)
          if (status !== 'waitlist') celebrate()
          toast(t(`event.regDone.${status}`), status === 'waitlist' ? 'info' : 'success')
        }}
      />}

      <Modal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title={t('event.cancelTitle')}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancelOpen(false)}>{t('common.back')}</Button>
            <Button
              variant="danger"
              icon={Ban}
              onClick={async () => {
                try {
                  await cancelEvent(user, event, cancelReason)
                  setCancelOpen(false)
                  toast(t('event.cancelledToast'))
                } catch (e) {
                  toast(errorText(t, e), 'error')
                }
              }}
            >
              {t('event.cancel')}
            </Button>
          </>
        }
      >
        <p className="mb-3 text-sm text-slate-600">{t('event.cancelText')}</p>
        <Textarea rows={3} value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder={t('event.cancelReasonPh')} />
      </Modal>
    </div>
  )
}
