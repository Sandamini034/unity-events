import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Handshake, Plus, Mail, Check, ListTodo, Trash2, Crown, ShieldCheck, Clock, X } from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import { useI18n } from '../../../i18n'
import { useToast } from '../../../components/ui/Toast'
import { useCollection } from '../../../hooks/useData'
import { db } from '../../../lib/db'
import { Card, CardHeader, Button, Input, Select, Badge, ProgressBar, InstitutionLogo } from '../../../components/ui'
import { inviteInstitution, removeCoOrganiser } from '../../../lib/api'
import { cn } from '../../../lib/utils'

function Tasks({ event, instMap }) {
  const { user } = useAuth()
  const { t } = useI18n()
  const [title, setTitle] = useState('')
  const [owner, setOwner] = useState(user.institutionId)
  const tasks = event.tasks || []
  const done = tasks.filter((x) => x.done).length
  const save = (next) => db.update('events', event.id, { tasks: next })
  const add = (e) => {
    e.preventDefault()
    if (!title.trim()) return
    save([...tasks, { id: `t${Date.now()}`, title: title.trim(), institutionId: owner, done: false }])
    setTitle('')
  }
  return (
    <Card>
      <CardHeader title={t('plan.tasks')} subtitle={t('plan.tasksSub')} icon={ListTodo} action={<Badge color="brand">{done}/{tasks.length}</Badge>} />
      <div className="p-5">
        <ProgressBar value={done} max={tasks.length || 1} color="from-emerald-400 to-teal-500" className="mb-4" label={t('plan.tasks')} />
        <ul className="space-y-2">
          <AnimatePresence>
            {tasks.map((task) => (
              <motion.li key={task.id} layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className={cn('flex items-center gap-3 rounded-2xl p-3 ring-1 transition', task.done ? 'bg-emerald-50/60 ring-emerald-100' : 'bg-white ring-slate-200')}>
                <button
                  onClick={() => save(tasks.map((x) => (x.id === task.id ? { ...x, done: !x.done } : x)))}
                  className={cn('flex size-6 shrink-0 items-center justify-center rounded-lg border-2 transition', task.done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 hover:border-brand-400')}
                  aria-label={task.done ? t('plan.markUndone') : t('plan.markDone')}
                >
                  {task.done && <Check className="size-4" />}
                </button>
                <span className={cn('flex-1 text-sm font-medium', task.done ? 'text-slate-400 line-through' : 'text-slate-800')}>{task.title}</span>
                <span className="hidden items-center gap-1.5 rounded-full bg-slate-100 py-0.5 pl-0.5 pr-2.5 text-xs font-semibold text-slate-600 sm:flex">
                  <InstitutionLogo inst={instMap[task.institutionId]} size="sm" className="!size-5 !rounded-full !text-[10px]" />
                  {instMap[task.institutionId]?.name}
                </span>
                <button onClick={() => save(tasks.filter((x) => x.id !== task.id))} className="rounded-lg p-1.5 text-slate-300 hover:bg-rose-50 hover:text-rose-600" aria-label={t('common.delete')}>
                  <Trash2 className="size-4" />
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        <form onSubmit={add} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('plan.taskPh')} className="flex-1" />
          <Select value={owner} onChange={(e) => setOwner(e.target.value)} className="sm:w-52" aria-label={t('plan.who')}>
            {event.institutionIds.map((id) => (
              <option key={id} value={id}>{instMap[id]?.name}</option>
            ))}
          </Select>
          <Button type="submit" icon={Plus}>{t('common.add')}</Button>
        </form>
      </div>
    </Card>
  )
}

export default function PlanningTab({ event, instMap, role, setTab }) {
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
        <Tasks event={event} instMap={instMap} />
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
