import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, X, Download, Search, ClipboardList, Users, Lock, UserCog, UserPlus, ShieldCheck } from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import { useI18n } from '../../../i18n'
import { useToast } from '../../../components/ui/Toast'
import { useEventPeople } from '../../../hooks/useEvents'
import { Card, CardHeader, Button, Input, Select, Badge, Avatar, EmptyState, InstitutionLogo } from '../../../components/ui'
import RolesTable from '../../../components/events/RolesTable'
import { canApproveRegistration, setRegistrationStatus, setEventCoordinator } from '../../../lib/api'
import { personEventRole, canBeCoordinator, grantedCoordinatorIds } from '../../../lib/roles'
import { REG_STATUS_BADGE, EVENT_ROLE_BADGE } from '../../../lib/constants'
import { errorText } from '../../../lib/errors'
import { downloadFile, toCSV, fmtDate, cn } from '../../../lib/utils'

// Participant or coordinator, for this event only. Admins of the organising institutions
// always coordinate; people from other institutions can only take part.
function RolePicker({ event, person, busy, onChange }) {
  const { t } = useI18n()
  const role = personEventRole(event, person)
  if (role === 'orgAdmin') {
    return <Badge color={EVENT_ROLE_BADGE.orgAdmin} icon={ShieldCheck}>{t('eventRole.coordinator')} · {t('role.orgAdmin')}</Badge>
  }
  if (!canBeCoordinator(event, person) && role !== 'coordinator') {
    return (
      <span title={t('roles.otherInst')}>
        <Badge color={EVENT_ROLE_BADGE.participant}>{t('eventRole.participant')}</Badge>
      </span>
    )
  }
  return (
    <Select
      value={role}
      disabled={busy}
      onChange={(e) => onChange(person, e.target.value === 'coordinator')}
      aria-label={t('roles.eventRole')}
      className={cn('!w-auto !py-1 !pl-2.5 !text-xs font-semibold', role === 'coordinator' ? '!bg-amber-50 !text-amber-800 !ring-amber-200' : '!bg-teal-50 !text-teal-800')}
    >
      <option value="participant">{t('eventRole.participant')}</option>
      <option value="coordinator">{t('eventRole.coordinator')}</option>
    </Select>
  )
}

// Everyone who coordinates the event, and a picker to make another member a coordinator
function EventCoordinators({ event, instMap, people, members, coordinators, users, regs, busy, onChange }) {
  const { t } = useI18n()
  const [pick, setPick] = useState('')
  // Coordinators we have no profile for here (older events) are still shown so they can be removed
  const known = new Set(coordinators.map((c) => c.id))
  const extra = grantedCoordinatorIds(event)
    .filter((id) => !known.has(id))
    .map((id) => ({ id, name: users[id]?.name || regs.find((r) => r.userId === id)?.userName || t('task.someone'), institutionId: users[id]?.institutionId, role: 'coordinator' }))
  const list = [...coordinators, ...extra]
  const candidates = members.filter((m) => personEventRole(event, m) === 'participant')

  return (
    <Card>
      <CardHeader title={t('roles.coordinatorsTitle')} subtitle={t('roles.coordinatorsSub')} icon={UserCog} action={<Badge color="brand">{list.length}</Badge>} />
      <div className="space-y-2 p-4">
        <AnimatePresence initial={false}>
          {list.map((c) => (
            <motion.div key={c.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} className="flex items-center gap-3 rounded-2xl bg-gradient-to-br from-slate-50 to-brand-50/60 p-2.5 ring-1 ring-slate-200">
              <Avatar name={c.name} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-slate-800">{c.name}</p>
                <p className="truncate text-xs text-slate-500">{instMap[c.institutionId]?.name}</p>
                {c.role === 'orgAdmin' ? (
                  <Badge color={EVENT_ROLE_BADGE.orgAdmin} icon={ShieldCheck} className="mt-0.5">{t('role.orgAdmin')}</Badge>
                ) : !people[c.id]?.registered ? (
                  <Badge color="slate" className="mt-0.5">{t('roles.notRegistered')}</Badge>
                ) : null}
              </div>
              {c.role === 'orgAdmin' ? (
                <span className="p-1.5 text-slate-300" title={t('roles.adminAlways')}><Lock className="size-4" /></span>
              ) : (
                <button disabled={busy} onClick={() => onChange(users[c.id] || c, false)} className="rounded-lg p-1.5 text-slate-300 hover:bg-rose-50 hover:text-rose-600" aria-label={t('roles.makeParticipant')} title={t('roles.makeParticipant')}>
                  <X className="size-4" />
                </button>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <div className="flex flex-col gap-2 border-t border-slate-100 bg-slate-50/60 p-4">
        <Select value={pick} onChange={(e) => setPick(e.target.value)} aria-label={t('roles.pick')}>
          <option value="">{candidates.length ? t('roles.pick') : t('roles.noCandidates')}</option>
          {candidates.map((m) => (
            <option key={m.id} value={m.id}>{m.name}{instMap[m.institutionId] ? ` · ${instMap[m.institutionId].name}` : ''}</option>
          ))}
        </Select>
        <Button
          icon={UserPlus}
          disabled={!pick}
          loading={busy}
          onClick={async () => {
            if (await onChange(users[pick], true)) setPick('')
          }}
        >
          {t('roles.make')}
        </Button>
      </div>
      <p className="flex items-start gap-2 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
        <Lock className="mt-0.5 size-3.5 shrink-0" /> {t('roles.note')}
      </p>
    </Card>
  )
}

export default function ParticipantsTab({ event, regs, instMap }) {
  const { user } = useAuth()
  const { t, lang } = useI18n()
  const toast = useToast()
  const [status, setStatus] = useState('all')
  const [inst, setInst] = useState('all')
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const { people, members, coordinators, users } = useEventPeople(event, regs)

  // Give or take away the coordinator role (for this event only)
  const changeRole = async (person, give) => {
    if (!person) return false
    setBusy(true)
    try {
      await setEventCoordinator(user, event, person, give)
      toast(give ? t('roles.made', { name: person.name || '' }) : t('roles.removed', { name: person.name || '' }))
      return true
    } catch (e) {
      toast(errorText(t, e), 'error')
      return false
    } finally {
      setBusy(false)
    }
  }

  const list = useMemo(
    () =>
      regs
        .filter((r) => r.status !== 'cancelled')
        .filter((r) => status === 'all' || r.status === status)
        .filter((r) => inst === 'all' || r.institutionId === inst)
        .filter((r) => !q || r.userName?.toLowerCase().includes(q.toLowerCase()))
        .sort((a, b) => ['pending', 'waitlist', 'approved', 'rejected'].indexOf(a.status) - ['pending', 'waitlist', 'approved', 'rejected'].indexOf(b.status) || a.createdAt - b.createdAt),
    [regs, status, inst, q],
  )
  const counts = ['approved', 'pending', 'waitlist', 'rejected'].map((s) => ({ s, n: regs.filter((r) => r.status === s).length }))
  const insts = [...new Set(regs.map((r) => r.institutionId))]

  const exportCSV = () => {
    const rows = regs
      .filter((r) => r.status !== 'cancelled')
      .map((r) => ({
        name: r.userName,
        institution: instMap[r.institutionId]?.name || '',
        event_role: personEventRole(event, users[r.userId] || { id: r.userId }) === 'participant' ? 'participant' : 'coordinator',
        status: r.status,
        type: r.type,
        team: r.teamName || '',
        registered: new Date(r.createdAt).toISOString(),
        checked_in: r.checkInTime ? new Date(r.checkInTime).toISOString() : '',
        ...Object.fromEntries((event.customQuestions || []).map((qq) => [qq.label, r.answers?.[qq.id] || ''])),
      }))
    downloadFile(`${event.title.replace(/\W+/g, '-')}-participants.csv`, toCSV(rows), 'text/csv;charset=utf-8')
  }

  const act = async (r, s) => {
    await setRegistrationStatus(r, s, event)
    toast(t(`part.${s}Toast`, { name: r.userName }))
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {counts.map(({ s, n }, i) => (
          <motion.button
            key={s}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            onClick={() => setStatus(status === s ? 'all' : s)}
            className={cn('card p-4 text-left transition hover:-translate-y-0.5', status === s && 'ring-2 ring-brand-500')}
          >
            <Badge color={REG_STATUS_BADGE[s]}>{t(`reg.status.${s}`)}</Badge>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">{n}</p>
          </motion.button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_360px]">
      <div className="min-w-0 space-y-3">
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <div className="flex-1">
            <Input icon={Search} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('part.search')} />
          </div>
          <Select value={inst} onChange={(e) => setInst(e.target.value)} className="sm:w-56" aria-label={t('part.institution')}>
            <option value="all">{t('part.allInstitutions')}</option>
            {insts.map((id) => (
              <option key={id} value={id}>{instMap[id]?.name}</option>
            ))}
          </Select>
          <Button variant="secondary" icon={Download} onClick={exportCSV}>{t('common.exportCsv')}</Button>
        </div>
        {list.length === 0 ? (
          <EmptyState icon={ClipboardList} title={t('part.none')} />
        ) : (
          <ul className="divide-y divide-slate-100">
            {list.map((r) => {
              const allowed = canApproveRegistration(event, user, r)
              return (
                <li key={r.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Avatar name={r.userName} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-800">
                        {r.userName}
                        {r.teamName && <span className="ml-2 text-xs font-normal text-slate-500">· {t('part.teamLabel', { name: r.teamName })}</span>}
                      </p>
                      <div className="flex items-center gap-1.5 truncate text-xs text-slate-500">
                        <InstitutionLogo inst={instMap[r.institutionId]} size="sm" className="!size-5 !rounded-md !text-[11px]" />
                        {instMap[r.institutionId]?.name} · {fmtDate(r.createdAt, lang)}
                      </div>
                      {Object.keys(r.answers || {}).length > 0 && (
                        <p className="mt-1 truncate text-xs text-slate-500">
                          {(event.customQuestions || []).filter((qq) => r.answers[qq.id]).map((qq) => `${qq.label}: ${r.answers[qq.id]}`).join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <RolePicker event={event} person={users[r.userId] || { id: r.userId, name: r.userName, institutionId: r.institutionId }} busy={busy} onChange={changeRole} />
                    {r.checkInTime && <Badge color="teal">{t('part.checkedIn')}</Badge>}
                    <Badge color={REG_STATUS_BADGE[r.status]}>{t(`reg.status.${r.status}`)}</Badge>
                    {allowed ? (
                      <>
                        {r.status !== 'approved' && (
                          <Button size="xs" variant="success" icon={Check} onClick={() => act(r, 'approved')}>{t('common.approve')}</Button>
                        )}
                        {r.status !== 'rejected' && (
                          <Button size="xs" variant="ghost" icon={X} className="text-rose-600 hover:bg-rose-50" onClick={() => act(r, 'rejected')}>{t('common.reject')}</Button>
                        )}
                      </>
                    ) : (
                      <span className="flex items-center gap-1 text-xs text-slate-400" title={t('part.otherApproves')}>
                        <Lock className="size-3.5" /> {t('part.partnerApproves')}
                      </span>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
      <p className="flex items-center gap-1.5 text-xs text-slate-500">
        <Users className="size-3.5" /> {t('part.rule')}
      </p>
      </div>
      <div className="space-y-6">
        <EventCoordinators event={event} instMap={instMap} people={people} members={members} coordinators={coordinators} users={users} regs={regs} busy={busy} onChange={changeRole} />
        <RolesTable />
      </div>
      </div>
    </div>
  )
}
