import { useEffect, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { ListTodo, Plus, Lock, UserCog, ArrowRight } from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import { useI18n } from '../../../i18n'
import { useToast } from '../../../components/ui/Toast'
import { useCollection } from '../../../hooks/useData'
import { useEventPeople } from '../../../hooks/useEvents'
import { Card, CardHeader, Button, Input, Select, Badge, ProgressBar, Avatar, EmptyState } from '../../../components/ui'
import { TaskItem } from '../../../components/events/TaskList'
import RolesTable, { TASK_ROWS } from '../../../components/events/RolesTable'
import { addTask, moveOldTasks } from '../../../lib/api'
import { assignableRegs, dueFromInput, sortTasks, statusOf } from '../../../lib/tasks'
import { teamMeta } from '../../../lib/teams'
import { errorText } from '../../../lib/errors'
import { cn } from '../../../lib/utils'

// Add a task and give it to an organising institution, a team, a coordinator or a participant
function AddTask({ event, instMap, regs, people, teams, coordinators }) {
  const { user } = useAuth()
  const { t, tr } = useI18n()
  const toast = useToast()
  const ownInst = event.institutionIds.includes(user.institutionId) ? user.institutionId : event.hostInstitutionId
  const [title, setTitle] = useState('')
  const [assignTo, setAssignTo] = useState(`inst:${ownInst}`)
  const [due, setDue] = useState('')
  const [busy, setBusy] = useState(false)
  // Coordinators who also registered are listed once, as coordinators
  const coordIds = new Set(coordinators.map((c) => c.id))
  const participants = people.filter((r) => !coordIds.has(r.userId))
  // Custom teams first, then the generated ones in their usual order
  const usable = teams
    .filter((tm) => tm.memberIds?.length)
    .sort((a, b) => Number(b.kind === 'custom') - Number(a.kind === 'custom') || (a.nameIndex ?? 99) - (b.nameIndex ?? 99) || (a.createdAt || 0) - (b.createdAt || 0))

  const add = async (e) => {
    e.preventDefault()
    const text = title.trim()
    if (!text || busy) return
    setBusy(true)
    // Clear the box straight away, so the next task can be typed while this one saves
    setTitle('')
    try {
      const task = await addTask(user, event, { title: text, assignTo, regs, teams, coordinators, dueAt: dueFromInput(due) })
      toast(task.assigneeId ? t('task.assigned', { name: task.assigneeName }) : task.teamId ? t('task.assignedTeam', { name: tr(teamMeta(teams.find((x) => x.id === task.teamId))) }) : t('task.added'))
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
          <optgroup label={t('task.groupTeams')}>
            {usable.length === 0 ? (
              <option value="" disabled>{t('task.noTeams')}</option>
            ) : (
              usable.map((tm) => (
                <option key={tm.id} value={`team:${tm.id}`}>{teamMeta(tm).emoji} {tr(teamMeta(tm))} · {t('teams.members', { n: tm.memberIds.length })}</option>
              ))
            )}
          </optgroup>
          <optgroup label={t('task.groupCoordinators')}>
            {coordinators.map((c) => (
              <option key={c.id} value={`user:${c.id}`}>{c.name}{instMap[c.institutionId] ? ` · ${instMap[c.institutionId].name}` : ''}</option>
            ))}
          </optgroup>
          <optgroup label={t('task.groupPeople')}>
            {participants.length === 0 ? (
              <option value="" disabled>{t('task.noPeople')}</option>
            ) : (
              participants.map((r) => (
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

// Who coordinates this event (roles are changed on the Participants tab)
function Coordinators({ coordinators, instMap, setTab }) {
  const { t } = useI18n()
  return (
    <Card>
      <CardHeader title={t('roles.coordinatorsTitle')} subtitle={t('roles.coordinatorsShort')} icon={UserCog} action={<Badge color="brand">{coordinators.length}</Badge>} />
      <ul className="space-y-1.5 p-4">
        {coordinators.map((c) => (
          <li key={c.id} className="flex items-center gap-2.5">
            <Avatar name={c.name} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-slate-800">{c.name}</span>
              <span className="block truncate text-xs text-slate-500">{instMap[c.institutionId]?.name}</span>
            </span>
            {c.role === 'orgAdmin' && <Badge color="brand">{t('role.orgAdmin')}</Badge>}
          </li>
        ))}
      </ul>
      <div className="border-t border-slate-100 p-3">
        <Button variant="soft" size="sm" icon={ArrowRight} className="w-full" onClick={() => setTab('participants')}>{t('roles.changeRoles')}</Button>
      </div>
    </Card>
  )
}

export default function TasksTab({ event, regs, teams = [], instMap, coordinator, myTasks, setTab }) {
  const { user } = useAuth()
  const { t } = useI18n()
  const manage = coordinator
  const { data: all } = useCollection('tasks', [['eventId', '==', event.id]], { enabled: manage })
  const { coordinators } = useEventPeople(manage ? event : null, manage ? regs : [])
  const [filter, setFilter] = useState('all')
  const people = assignableRegs(regs)

  // Tasks used to live inside the event document: a coordinator moves them over once
  const oldTasks = event.tasks?.length || 0
  useEffect(() => {
    if (coordinator && oldTasks) moveOldTasks(user, event)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event.id, oldTasks, coordinator])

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
                  <TaskItem
                    key={task.id}
                    task={task}
                    event={event}
                    instMap={instMap}
                    canManage={manage}
                    teamGone={!!task.teamId && manage && !teams.some((tm) => tm.id === task.teamId)}
                    stillIn={!task.registrationId || people.some((r) => r.userId === task.assigneeId)}
                  />
                ))}
              </AnimatePresence>
            </ul>
          )}
          {manage && <AddTask event={event} instMap={instMap} regs={regs} people={people} teams={teams} coordinators={coordinators} />}
          <p className="mt-3 flex items-start gap-2 text-xs text-slate-500">
            <Lock className="mt-0.5 size-3.5 shrink-0" /> {t('task.onlyOrganisers')}
          </p>
        </div>
      </Card>

      <div className="space-y-6">
        {manage && coordinators.length > 0 && <Coordinators coordinators={coordinators} instMap={instMap} setTab={setTab} />}
        <RolesTable rows={TASK_ROWS} note={false} />
      </div>
    </div>
  )
}
