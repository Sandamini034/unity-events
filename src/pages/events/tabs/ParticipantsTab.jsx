import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Check, X, Download, Search, ClipboardList, Users, Lock } from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import { useI18n } from '../../../i18n'
import { useToast } from '../../../components/ui/Toast'
import { Card, Button, Input, Select, Badge, Avatar, EmptyState, InstitutionLogo } from '../../../components/ui'
import { canApproveRegistration, setRegistrationStatus } from '../../../lib/api'
import { REG_STATUS_BADGE } from '../../../lib/constants'
import { downloadFile, toCSV, fmtDate, cn } from '../../../lib/utils'

export default function ParticipantsTab({ event, regs, instMap }) {
  const { user } = useAuth()
  const { t, lang } = useI18n()
  const toast = useToast()
  const [status, setStatus] = useState('all')
  const [inst, setInst] = useState('all')
  const [q, setQ] = useState('')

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
                  <div className="flex items-center gap-2">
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
  )
}
