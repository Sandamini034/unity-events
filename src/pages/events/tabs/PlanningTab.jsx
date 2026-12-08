import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Handshake, Plus, Mail, Check, ListTodo, Trash2, Crown, ShieldCheck, Clock, X, Lock } from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import { useI18n } from '../../../i18n'
import { useToast } from '../../../components/ui/Toast'
import { useCollection } from '../../../hooks/useData'
import { Card, CardHeader, Button, Input, Select, Badge, ProgressBar, InstitutionLogo, Avatar } from '../../../components/ui'
import { TaskTick } from '../../../components/events/TaskList'
import { inviteInstitution, removeCoOrganiser, addTask, deleteTask, moveOldTasks } from '../../../lib/api'
import { assignableRegs, byCreated } from '../../../lib/tasks'
import { errorText } from '../../../lib/errors'
import { cn } from '../../../lib/utils'

// Only the event's organisers see this tab, so only they can add, assign and delete tasks.
// A task goes to an organising institution or to one registered (approved) participant.
function Tasks({ event, instMap, regs }) {
  const { user } = useAuth()
  const { t } = useI18n()
  const toast = useToast()
  const { data: tasks } = useCollection('tasks', [['eventId', '==', event.id]], { sort: byCreated })
  const people = assignableRegs(regs)
  const ownInst = event.institutionIds.includes(user.institutionId) ? user.institutionId : event.hostInstitutionId
  const [title, setTitle] = useState('')
  const [assignTo, setAssignTo] = useState(`inst:${ownInst}`)
  const [busy, setBusy] = useState(false)
  const done = tasks.filter((x) => x.done).length

  // Tasks used to live inside the event document: move them over once
  const oldTasks = event.tasks?.length || 0
  useEffect(() => {
    if (oldTasks) moveOldTasks(user, event)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event.id, oldTasks])

  const add = async (e) => {
    e.preventDefault()
    const text = title.trim()
    if (!text || busy) return
    setBusy(true)
    // Clear the box straight away, so the next task can be typed while this one saves
    setTitle('')
    try {
      await addTask(user, event, { title: text, assignTo, regs })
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
    <Card>
      <CardHeader title={t('plan.tasks')} subtitle={t('plan.tasksSub')} icon={ListTodo} action={<Badge color="brand">{done}/{tasks.length}</Badge>} />
      <div className="p-5">
        <ProgressBar value={done} max={tasks.length || 1} color="from-emerald-400 to-teal-500" className="mb-4" label={t('plan.tasks')} />
        {tasks.length === 0 && <p className="rounded-2xl bg-slate-50 p-4 text-center text-sm text-slate-500">{t('task.empty')}</p>}
        <ul className="space-y-2">
          <AnimatePresence initial={false}>
            {tasks.map((task) => {
              const person = !!task.assigneeId
              const stillIn = !person || people.some((r) => r.userId === task.assigneeId)
              return (
                <motion.li key={task.id} layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className={cn('flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl p-3 ring-1 transition sm:flex-nowrap', task.done ? 'bg-emerald-50/60 ring-emerald-100' : 'bg-white ring-slate-200')}>
                  <TaskTick task={task} />
                  <span className={cn('min-w-0 flex-1 break-words text-sm font-medium', task.done ? 'text-slate-400 line-through' : 'text-slate-800')}>{task.title}</span>
                  {person ? (
                    <span className="order-last flex w-full items-center gap-1.5 pl-9 sm:order-none sm:w-auto sm:pl-0">
                      <span className="flex max-w-full items-center gap-1.5 rounded-full bg-sky-50 py-0.5 pl-0.5 pr-2.5 text-xs font-semibold text-sky-800 ring-1 ring-sky-100" title={t('task.participant')}>
                        <Avatar name={task.assigneeName} size="xs" />
                        <span className="truncate">{task.assigneeName}</span>
                      </span>
                      {!stillIn && <Badge color="amber">{t('task.notRegistered')}</Badge>}
                    </span>
                  ) : (
                    <span className="order-last flex w-full items-center pl-9 sm:order-none sm:w-auto sm:pl-0">
                      <span className="flex max-w-full items-center gap-1.5 rounded-full bg-slate-100 py-0.5 pl-0.5 pr-2.5 text-xs font-semibold text-slate-600">
                        <InstitutionLogo inst={instMap[task.institutionId]} size="sm" className="!size-5 !rounded-full !text-[10px]" />
                        <span className="truncate">{instMap[task.institutionId]?.name}</span>
                      </span>
                    </span>
                  )}
                  <button
                    onClick={() => deleteTask(task).catch((err) => toast(errorText(t, err), 'error'))}
                    className="rounded-lg p-1.5 text-slate-300 hover:bg-rose-50 hover:text-rose-600"
                    aria-label={t('common.delete')}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </motion.li>
              )
            })}
          </AnimatePresence>
        </ul>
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
            <Button type="submit" icon={Plus} loading={busy}>{t('common.add')}</Button>
          </div>
        </form>
        <p className="mt-3 flex items-start gap-2 text-xs text-slate-500">
          <Lock className="mt-0.5 size-3.5 shrink-0" /> {t('task.onlyOrganisers')}
        </p>
      </div>
    </Card>
  )
}

export default function PlanningTab({ event, regs, instMap, role, setTab }) {
  const { user } = useAuth()
  const { t } = useI18n()
  const toast = useToast()
  const { data: invites } = useCollection('invitations', [['eventId', '==', event.id]])
  const { data: allEvents } = useCollection('events', [['institutionIds', 'array-contains', event.hostInstitutionId]])
  const [pick, setPick] = useState('')
  const lead = role === 'lead' || role === 'admin'
  const candidates = Object.values(instMap).filter((i) => i.status === 'approved' && !event.institutionIds.includes(i.id) && !invites.some((v) => v.toInstitutionId === i.id && v.status === 'pending'))
  const pending = invites.filter((v) => v.status === 'pending')
  const history = allEvents.filter((e) => e.id !== event.id && e.coOrganiserIds?.length && e.institutionIds.some((id) => id !== event.hostInstitutionId && event.institutionIds.includes(id)))

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <Card>
          <CardHeader title={t('plan.organisers')} subtitle={t('plan.organisersSub')} icon={Handshake} />
          <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2">
            {event.institutionIds.map((id, i) => (
              <motion.div key={id} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.06 }} className="flex items-center gap-3 rounded-2xl bg-gradient-to-br from-slate-50 to-brand-50/50 p-4 ring-1 ring-slate-200">
                <InstitutionLogo inst={instMap[id]} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-slate-900">{instMap[id]?.name}</p>
                  <p className="text-xs text-slate-500">{instMap[id]?.district}</p>
                  <Badge color={id === event.hostInstitutionId ? 'amber' : 'brand'} icon={id === event.hostInstitutionId ? Crown : Handshake} className="mt-1">
                    {id === event.hostInstitutionId ? t('plan.lead') : t('plan.co')}
                  </Badge>
                </div>
                {lead && id !== event.hostInstitutionId && (
                  <button onClick={() => removeCoOrganiser(event, id)} className="rounded-lg p-1.5 text-slate-300 hover:bg-rose-50 hover:text-rose-600" aria-label={t('common.remove')}>
                    <X className="size-4" />
                  </button>
                )}
              </motion.div>
            ))}
          </div>
          {pending.length > 0 && (
            <div className="border-t border-slate-100 px-5 py-3">
              {pending.map((v) => (
                <p key={v.id} className="flex items-center gap-2 py-1 text-sm text-slate-600">
                  <Clock className="size-4 text-amber-500" /> {t('plan.waiting', { name: instMap[v.toInstitutionId]?.name })}
                </p>
              ))}
            </div>
          )}
          {lead && (
            <div className="flex flex-col gap-2 border-t border-slate-100 bg-slate-50/60 p-5 sm:flex-row">
              <Select value={pick} onChange={(e) => setPick(e.target.value)} className="flex-1" aria-label={t('plan.invite')}>
                <option value="">{t('plan.chooseInst')}</option>
                {candidates.map((i) => (
                  <option key={i.id} value={i.id}>{i.logo} {i.name} · {i.district}</option>
                ))}
              </Select>
              <Button
                icon={Mail}
                disabled={!pick}
                onClick={async () => {
                  await inviteInstitution(user, event, pick)
                  setPick('')
                  toast(t('plan.invited'))
                }}
              >
                {t('plan.invite')}
              </Button>
            </div>
          )}
        </Card>
        <Tasks event={event} instMap={instMap} regs={regs} />
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader title={t('plan.permissions')} icon={ShieldCheck} />
          <div className="p-5 text-sm">
            <table className="w-full">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-slate-400">
                  <th className="pb-2 font-semibold">{t('plan.action')}</th>
                  <th className="pb-2 text-center font-semibold">{t('plan.lead')}</th>
                  <th className="pb-2 text-center font-semibold">{t('plan.co')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[
                  ['perm.edit', true, false],
                  ['perm.invite', true, false],
                  ['perm.teams', true, false],
                  ['perm.announce', true, true],
                  ['perm.approveOwn', true, true],
                  ['perm.checkin', true, true],
                  ['perm.tasks', true, true],
                  ['perm.chat', true, true],
                ].map(([k, l, c]) => (
                  <tr key={k}>
                    <td className="py-2 text-slate-700">{t(k)}</td>
                    <td className="py-2 text-center">{l ? <Check className="mx-auto size-4 text-emerald-600" /> : <X className="mx-auto size-4 text-slate-300" />}</td>
                    <td className="py-2 text-center">{c ? <Check className="mx-auto size-4 text-emerald-600" /> : <X className="mx-auto size-4 text-slate-300" />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card>
          <CardHeader title={t('plan.history')} subtitle={t('plan.historySub')} icon={Handshake} />
          <div className="p-3">
            {history.length === 0 ? (
              <p className="p-3 text-sm text-slate-500">{t('plan.noHistory')}</p>
            ) : (
              history.map((e) => (
                <a key={e.id} href={`/events/${e.id}`} className="block rounded-xl p-3 transition hover:bg-slate-50">
                  <p className="text-sm font-semibold text-slate-800">{e.title}</p>
                  <p className="text-xs text-slate-500">{e.institutionIds.map((id) => instMap[id]?.name).join(' · ')}</p>
                </a>
              ))
            )}
          </div>
        </Card>
        {event.coOrganiserIds?.length > 0 && (
          <Button variant="soft" className="w-full" onClick={() => setTab('chat')}>{t('plan.openOrgChat')}</Button>
        )}
      </div>
    </div>
  )
}
