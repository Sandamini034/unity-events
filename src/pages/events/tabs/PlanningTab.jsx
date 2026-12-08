import { useState } from 'react'
import { motion } from 'framer-motion'
import { Handshake, Mail, Check, ListTodo, Crown, ShieldCheck, Clock, X } from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import { useI18n } from '../../../i18n'
import { useToast } from '../../../components/ui/Toast'
import { useCollection } from '../../../hooks/useData'
import { Card, CardHeader, Button, Select, Badge, InstitutionLogo } from '../../../components/ui'
import { inviteInstitution, removeCoOrganiser } from '../../../lib/api'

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
        {/* Tasks have their own tab, shared with members who have organiser access */}
        <Card className="flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 text-white shadow-md">
            <ListTodo className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-bold text-slate-900">{t('plan.tasks')}</p>
            <p className="text-sm text-slate-500">{t('task.planningHint')}</p>
          </div>
          <Button variant="soft" icon={ListTodo} onClick={() => setTab('tasks')}>{t('task.openTasks')}</Button>
        </Card>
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
                  ['task.perm.give', true, false],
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
