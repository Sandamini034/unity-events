import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ListTodo, Plus, Lock, KeyRound, UserPlus, X, Check, ShieldCheck } from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import { useI18n } from '../../../i18n'
import { useToast } from '../../../components/ui/Toast'
import { useCollection } from '../../../hooks/useData'
import { Card, CardHeader, Button, Input, Select, Badge, ProgressBar, Avatar, EmptyState } from '../../../components/ui'
import { TaskItem } from '../../../components/events/TaskList'
import { addTask, moveOldTasks, setMemberOrganiser, canManageTasks } from '../../../lib/api'
import { assignableRegs, accessCandidates, dueFromInput, sortTasks, statusOf } from '../../../lib/tasks'
import { errorText } from '../../../lib/errors'
import { cn } from '../../../lib/utils'

// Add a task and give it to an organising institution or a registered member
function AddTask({ event, instMap, regs, people }) {
  const { user } = useAuth()
  const { t } = useI18n()
  const toast = useToast()
  const ownInst = event.institutionIds.includes(user.institutionId) ? user.institutionId : event.hostInstitutionId
  const [title, setTitle] = useState('')
  const [assignTo, setAssignTo] = useState(people.length && !event.institutionIds.includes(user.institutionId) ? `reg:${people[0].id}` : `inst:${ownInst}`)
  const [due, setDue] = useState('')
  const [busy, setBusy] = useState(false)

  const add = async (e) => {
    e.preventDefault()
    const text = title.trim()
    if (!text || busy) return
    setBusy(true)
    // Clear the box straight away, so the next task can be typed while this one saves
    setTitle('')
    try {
      await addTask(user, event, { title: text, assignTo, regs, dueAt: dueFromInput(due) })
      const reg = assignTo.startsWith('reg:') && people.find((r) => `reg:${r.id}` === assignTo)
      toast(reg ? t('task.assigned', { name: reg.userName }) : t('task.added'))
    } catch (err) {
      setTitle(text)
      toast(errorText(t, err), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={add} className="mt-4 space-y-2 rounded-2xl bg-slate-50/80 p-3 ring-1 ring-slate-200">
      <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('plan.taskPh')} aria-label={t('plan.taskPh')} className="w-full" />
      <div className="flex flex-col gap-2 sm:flex-row">
        <Select value={assignTo} onChange={(e) => setAssignTo(e.target.value)} className="min-w-0 flex-1" aria-label={t('plan.who')}>
          <optgroup label={t('plan.organisers')}>
            {event.institutionIds.map((id) => (
              <option key={id} value={`inst:${id}`}>{instMap[id]?.name}</option>
            ))}
          </optgroup>
          <optgroup label={t('task.groupPeople')}>
            {people.length === 0 ? (
              <option value="" disabled>{t('task.noPeople')}</option>
            ) : (
              people.map((r) => (
                <option key={r.id} value={`reg:${r.id}`}>{r.userName}{instMap[r.institutionId] ? ` · ${instMap[r.institutionId].name}` : ''}</option>
              ))
            )}
          </optgroup>
        </Select>
        <Input type="date" value={due} onChange={(e) => setDue(e.target.value)} aria-label={t('task.due')} title={t('task.due')} className="sm:w-44" />
        <Button type="submit" icon={Plus} loading={busy}>{t('common.add')}</Button>
      </div>
    </form>
  )
}

// The lead organiser picks registered members who may add and assign tasks for this event only
function OrganiserAccess({ event, regs, instMap, lead }) {
  const { t } = useI18n()
  const toast = useToast()
  const [pick, setPick] = useState('')
  const [busy, setBusy] = useState(false)
  const ids = event.memberOrganiserIds || []
  const candidates = accessCandidates(regs, event)
  const regOf = (uid) => regs.find((r) => r.userId === uid && r.status === 'approved') || regs.find((r) => r.userId === uid)

  const change = async (uid, give) => {
    setBusy(true)
    try {
      await setMemberOrganiser(event, uid, give)
      toast(give ? t('task.accessGiven', { name: regOf(uid)?.userName || '' }) : t('task.accessRemoved'))
      setPick('')
    } catch (e) {
      toast(errorText(t, e), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader title={t('task.accessTitle')} subtitle={t('task.accessSub')} icon={KeyRound} action={ids.length > 0 && <Badge color="brand">{ids.length}</Badge>} />
      <div className="space-y-2 p-4">
        {ids.length === 0 && <p className="px-1 text-sm text-slate-500">{t('task.accessNone')}</p>}
        <AnimatePresence initial={false}>
          {ids.map((uid) => {
            const reg = regOf(uid)
            return (
              <motion.div key={uid} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} className="flex items-center gap-3 rounded-2xl bg-gradient-to-br from-slate-50 to-brand-50/60 p-2.5 ring-1 ring-slate-200">
                <Avatar name={reg?.userName || '?'} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-800">{reg?.userName || t('task.someone')}</p>
                  <p className="truncate text-xs text-slate-500">{instMap[reg?.institutionId]?.name}</p>
                  {reg?.status !== 'approved' && <Badge color="amber" className="mt-0.5">{t('task.notRegistered')}</Badge>}
                </div>
                {lead && (
                  <button disabled={busy} onClick={() => change(uid, false)} className="rounded-lg p-1.5 text-slate-300 hover:bg-rose-50 hover:text-rose-600" aria-label={t('common.remove')}>
                    <X className="size-4" />
                  </button>
                )}
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
      {lead && (
        <div className="flex flex-col gap-2 border-t border-slate-100 bg-slate-50/60 p-4">
          <Select value={pick} onChange={(e) => setPick(e.target.value)} aria-label={t('task.accessPick')}>
            <option value="">{candidates.length ? t('task.accessPick') : t('task.noPeople')}</option>
            {candidates.map((r) => (
              <option key={r.userId} value={r.userId}>{r.userName}{instMap[r.institutionId] ? ` · ${instMap[r.institutionId].name}` : ''}</option>
            ))}
          </Select>
          <Button icon={UserPlus} disabled={!pick} loading={busy} onClick={() => change(pick, true)}>{t('task.accessGive')}</Button>
        </div>
      )}
      <p className="flex items-start gap-2 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
        <Lock className="mt-0.5 size-3.5 shrink-0" /> {t('task.accessNote')}
      </p>
    </Card>
  )
}

function WhoCan() {
  const { t } = useI18n()
  const yes = <Check className="mx-auto size-4 text-emerald-600" />
  const no = <X className="mx-auto size-4 text-slate-300" />
  const rows = [
    ['task.perm.give', <span className="text-xs font-semibold text-amber-700">{t('plan.lead')}</span>, no, no],
    ['perm.tasks', yes, yes, no],
    ['task.perm.seeAll', yes, yes, no],
    ['task.perm.delete', yes, yes, no],
    ['task.perm.update', yes, yes, yes],
  ]
  return (
    <Card>
      <CardHeader title={t('plan.permissions')} icon={ShieldCheck} />
      <div className="p-4 text-sm">
        {/* Fixed columns so long Sinhala/Tamil headings wrap instead of pushing the table out of the card */}
        <table className="w-full table-fixed">
          <thead>
            <tr className="text-left text-[10px] leading-snug text-slate-400">
              <th className="w-[34%] pb-2 font-semibold">{t('plan.action')}</th>
              <th className="px-0.5 pb-2 text-center font-semibold hyphens-auto [overflow-wrap:anywhere]">{t('task.col.organisers')}</th>
              <th className="px-0.5 pb-2 text-center font-semibold hyphens-auto [overflow-wrap:anywhere]">{t('task.accessTitle')}</th>
              <th className="px-0.5 pb-2 text-center font-semibold hyphens-auto [overflow-wrap:anywhere]">{t('event.tab.participants')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map(([k, a, b, c]) => (
              <tr key={k}>
                <td className="py-2 pr-2 text-slate-700 hyphens-auto break-words">{t(k)}</td>
                <td className="py-2 text-center">{a}</td>
                <td className="py-2 text-center">{b}</td>
                <td className="py-2 text-center">{c}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

export default function TasksTab({ event, regs, instMap, role, organiser, myTasks }) {
  const { user } = useAuth()
  const { t } = useI18n()
  const manage = canManageTasks(event, user)
  const lead = role === 'lead' || role === 'admin'
  const { data: all } = useCollection('tasks', [['eventId', '==', event.id]], { enabled: manage })
  const [filter, setFilter] = useState('all')
  const people = assignableRegs(regs)

  // Tasks used to live inside the event document: an organiser moves them over once
  const oldTasks = event.tasks?.length || 0
  useEffect(() => {
    if (organiser && oldTasks) moveOldTasks(user, event)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event.id, oldTasks, organiser])

  const tasks = manage ? all : myTasks
  const done = tasks.filter((x) => statusOf(x) === 'done').length
  const shown = sortTasks(tasks.filter((x) => filter === 'all' || (filter === 'done') === (statusOf(x) === 'done')))
  const filters = [
    ['all', t('task.filter.all'), tasks.length],
    ['open', t('task.filter.open'), tasks.length - done],
    ['done', t('task.status.done'), done],
  ]

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
      <Card>
        <CardHeader
          title={manage ? t('plan.tasks') : t('task.mine')}
          subtitle={manage ? t('plan.tasksSub') : t('task.mineSub')}
          icon={ListTodo}
          action={tasks.length > 0 && <Badge color="brand">{done}/{tasks.length}</Badge>}
        />
        <div className="p-5">
          {tasks.length > 0 && (
            <>
              <ProgressBar value={done} max={tasks.length} color="from-emerald-400 to-teal-500" className="mb-4" label={t('plan.tasks')} />
              <div className="mb-3 flex flex-wrap gap-1.5">
                {filters.map(([id, label, n]) => (
                  <button
                    key={id}
                    onClick={() => setFilter(id)}
                    aria-pressed={filter === id}
                    className={cn('rounded-full px-3 py-1 text-xs font-semibold transition', filter === id ? 'bg-brand-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-brand-50 hover:text-brand-700')}
                  >
                    {label} · {n}
                  </button>
                ))}
              </div>
            </>
          )}
          {tasks.length === 0 ? (
            manage ? (
              <p className="rounded-2xl bg-slate-50 p-4 text-center text-sm text-slate-500">{t('task.empty')}</p>
            ) : (
              <EmptyState icon={ListTodo} title={t('task.mineEmptyTitle')} description={t('task.mineEmpty')} />
            )
          ) : (
            <ul className="space-y-2.5">
              <AnimatePresence initial={false}>
                {shown.map((task) => (
                  <TaskItem key={task.id} task={task} event={event} instMap={instMap} canManage={manage} stillIn={!task.assigneeId || people.some((r) => r.userId === task.assigneeId)} />
                ))}
              </AnimatePresence>
            </ul>
          )}
          {manage && <AddTask event={event} instMap={instMap} regs={regs} people={people} />}
          <p className="mt-3 flex items-start gap-2 text-xs text-slate-500">
            <Lock className="mt-0.5 size-3.5 shrink-0" /> {t('task.onlyOrganisers')}
          </p>
        </div>
      </Card>

      <div className="space-y-6">
        {manage && <OrganiserAccess event={event} regs={regs} instMap={instMap} lead={lead} />}
        <WhoCan />
      </div>
    </div>
  )
}
