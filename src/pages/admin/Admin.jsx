import { useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ShieldCheck, Building2, Users, ShieldAlert, CreditCard, Megaphone, ScrollText, Check, X, Ban, RotateCcw, Trash2, Search, LayoutDashboard, CalendarDays, Languages, Handshake, Send, EyeOff } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useI18n } from '../../i18n'
import { useToast } from '../../components/ui/Toast'
import { useCollection } from '../../hooks/useData'
import { useInstitutionMap } from '../../hooks/useEvents'
import { db } from '../../lib/db'
import { PageHeader, Tabs, Card, CardHeader, Button, Badge, Avatar, EmptyState, Input, Select, Textarea, StatCard, InstitutionLogo } from '../../components/ui'
import { setInstitutionStatus, setSuspended, resolveReport, resolvePlanRequest, postNotice } from '../../lib/api'
import { ROLE_BADGE } from '../../lib/constants'
import { roleOf } from '../../lib/roles'
import { PLANS } from '../../lib/plans'
import { fmtDate, timeAgo, monthKey, fmtNumber } from '../../lib/utils'

function Overview() {
  const { t } = useI18n()
  const { data: insts } = useCollection('institutions')
  const { data: users } = useCollection('users')
  const { data: events } = useCollection('events')
  const { data: subs } = useCollection('subscriptions')
  const translated = subs.reduce((s, x) => s + (x.usage?.[monthKey()]?.translated || 0), 0)
  const planCounts = Object.keys(PLANS).map((p) => ({ p, n: subs.filter((s) => (s.plan || 'free') === p).length }))
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Building2} label={t('dash.stat.institutions')} value={insts.filter((i) => i.status === 'approved').length} />
        <StatCard icon={Users} label={t('dash.stat.users')} value={users.length} color="from-teal-400 to-emerald-500" delay={0.05} />
        <StatCard icon={CalendarDays} label={t('dash.stat.events')} value={events.length} color="from-sky-500 to-indigo-500" delay={0.1} />
        <StatCard icon={Handshake} label={t('rep.jointEvents')} value={events.filter((e) => e.coOrganiserIds?.length).length} color="from-orange-400 to-pink-500" delay={0.15} />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <p className="mb-4 font-bold text-slate-900">{t('admin.usage')}</p>
          <div className="flex items-center gap-4 rounded-2xl bg-gradient-to-br from-brand-50 to-fuchsia-50 p-4">
            <Languages className="size-8 text-brand-600" />
            <div>
              <p className="text-2xl font-extrabold text-slate-900">{fmtNumber(translated)}</p>
              <p className="text-sm text-slate-500">{t('admin.translatedMonth')}</p>
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">{t('admin.freeAllowance')}</p>
        </Card>
        <Card className="p-5">
          <p className="mb-4 font-bold text-slate-900">{t('admin.plans')}</p>
          <div className="space-y-3">
            {planCounts.map(({ p, n }) => (
              <div key={p} className="flex items-center gap-3">
                <span className={`size-3 rounded-full bg-gradient-to-r ${PLANS[p].color}`} />
                <span className="flex-1 text-sm font-semibold text-slate-700">{t(`plan.${p}`)}</span>
                <span className="text-sm font-bold text-slate-900">{n}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}

function InstitutionsTab() {
  const { user } = useAuth()
  const { t, lang } = useI18n()
  const toast = useToast()
  const { data } = useCollection('institutions', [], { sort: (a, b) => (a.status === 'pending' ? -1 : 1) - (b.status === 'pending' ? -1 : 1) || b.createdAt - a.createdAt })
  const { data: subs } = useCollection('subscriptions')
  const subMap = Object.fromEntries(subs.map((s) => [s.institutionId, s]))
  const STATUS = { approved: 'green', pending: 'amber', rejected: 'red', suspended: 'red' }
  const act = async (inst, status) => {
    await setInstitutionStatus(user, inst, status)
    toast(t(`admin.inst.${status}`, { name: inst.name }))
  }
  if (!data.length) return <Card><EmptyState icon={Building2} title={t('dir.none')} /></Card>
  return (
    <Card className="overflow-hidden">
      <ul className="divide-y divide-slate-100">
        {data.map((i) => (
          <motion.li layout key={i.id} className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center">
            <div className="flex flex-1 items-center gap-3">
              <InstitutionLogo inst={i} />
              <div className="min-w-0">
                <Link to={`/institutions/${i.id}`} className="font-bold text-slate-900 hover:text-brand-700">{i.name}</Link>
                <p className="text-xs text-slate-500">{t(`instType.${i.type}`)} · {i.district} · {i.contactName} ({i.contactEmail}) · {fmtDate(i.createdAt, lang)}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge color="slate">{t(`plan.${subMap[i.id]?.plan || 'free'}`)}</Badge>
              <Badge color={STATUS[i.status]}>{t(`instStatus.${i.status}`)}</Badge>
              {i.status === 'pending' && (
                <>
                  <Button size="xs" variant="success" icon={Check} onClick={() => act(i, 'approved')}>{t('common.approve')}</Button>
                  <Button size="xs" variant="ghost" icon={X} className="text-rose-600 hover:bg-rose-50" onClick={() => act(i, 'rejected')}>{t('common.reject')}</Button>
                </>
              )}
              {i.status === 'approved' && <Button size="xs" variant="ghost" icon={Ban} onClick={() => act(i, 'suspended')}>{t('admin.suspend')}</Button>}
              {(i.status === 'suspended' || i.status === 'rejected') && <Button size="xs" variant="ghost" icon={RotateCcw} onClick={() => act(i, 'approved')}>{t('admin.restore')}</Button>}
            </div>
          </motion.li>
        ))}
      </ul>
    </Card>
  )
}

function UsersTab() {
  const { user } = useAuth()
  const { t } = useI18n()
  const toast = useToast()
  const { map: instMap } = useInstitutionMap()
  const { data } = useCollection('users', [], { sort: (a, b) => a.name.localeCompare(b.name) })
  const [q, setQ] = useState('')
  const [role, setRole] = useState('')
  const list = data.filter((u) => (!role || roleOf(u) === role) && (!q || `${u.name} ${u.email}`.toLowerCase().includes(q.toLowerCase())))
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row">
        <div className="flex-1"><Input icon={Search} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('part.search')} /></div>
        <Select value={role} onChange={(e) => setRole(e.target.value)} className="sm:w-48" aria-label={t('manage.role')}>
          <option value="">{t('admin.allRoles')}</option>
          {['admin', 'orgAdmin', 'member'].map((r) => <option key={r} value={r}>{t(`role.${r}`)}</option>)}
        </Select>
      </div>
      <ul className="divide-y divide-slate-100">
        {list.map((u) => (
          <li key={u.id} className="flex flex-col gap-3 px-5 py-3 sm:flex-row sm:items-center">
            <div className="flex flex-1 items-center gap-3">
              <Avatar name={u.name} />
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-800">{u.name}</p>
                <p className="truncate text-xs text-slate-500">{u.email} · {instMap[u.institutionId]?.name || '—'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge color={ROLE_BADGE[roleOf(u)]}>{t(`role.${roleOf(u)}`)}</Badge>
              {!u.approved && <Badge color="amber">{t('admin.unapproved')}</Badge>}
              {u.suspended && <Badge color="red">{t('admin.suspended')}</Badge>}
              {u.id !== user.id && u.role !== 'admin' && (
                <Button size="xs" variant="ghost" icon={u.suspended ? RotateCcw : Ban} className={u.suspended ? '' : 'text-rose-600 hover:bg-rose-50'} onClick={async () => { await setSuspended(user, u, !u.suspended); toast(u.suspended ? t('admin.restored') : t('admin.suspendedToast')) }}>
                  {u.suspended ? t('admin.restore') : t('admin.suspend')}
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}

function ModerationTab() {
  const { user } = useAuth()
  const { t, lang } = useI18n()
  const toast = useToast()
  const [show, setShow] = useState('open')
  const { data: reports } = useCollection('reports', [], { sort: (a, b) => b.createdAt - a.createdAt })
  const { data: msgs } = useCollection('messages')
  const { data: users } = useCollection('users')
  const msgMap = Object.fromEntries(msgs.map((m) => [m.id, m]))
  const userMap = Object.fromEntries(users.map((u) => [u.id, u]))
  const list = reports.filter((r) => (show === 'open' ? r.status === 'open' : r.status !== 'open'))
  const act = async (r, action) => {
    await resolveReport(user, r, action)
    toast(t(`mod.${action}Toast`))
  }
  return (
    <div className="space-y-4">
      <Tabs value={show} onChange={setShow} tabs={[{ id: 'open', label: t('mod.open'), count: reports.filter((r) => r.status === 'open').length }, { id: 'closed', label: t('mod.closed') }]} />
      {list.length === 0 ? (
        <Card><EmptyState icon={ShieldCheck} title={t('mod.none')} description={t('mod.noneText')} /></Card>
      ) : (
        list.map((r) => {
          const m = msgMap[r.messageId]
          return (
            <motion.div key={r.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="p-5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <Badge color="red" icon={ShieldAlert}>{r.reason}</Badge>
                  <span>{t('mod.reportedBy', { name: userMap[r.reporterId]?.name || '—' })}</span>
                  <span>· {timeAgo(r.createdAt, lang)}</span>
                  {r.status !== 'open' && <Badge color="slate">{t(`mod.action.${r.action}`)}</Badge>}
                </div>
                {m && (
                  <div className="mt-3 rounded-2xl bg-slate-50 p-4">
                    <p className="text-xs font-semibold text-slate-500">{m.senderName}</p>
                    <p className="mt-1 text-slate-800" lang={m.originalLanguage}>{m.text}</p>
                    {m.translations?.[lang] && m.originalLanguage !== lang && <p className="mt-1 text-sm italic text-slate-500">{m.translations[lang]}</p>}
                    {m.removed && <Badge color="slate" icon={EyeOff} className="mt-2">{t('mod.alreadyRemoved')}</Badge>}
                  </div>
                )}
                {r.type === 'user' && <p className="mt-3 text-sm text-slate-700">{t('mod.userReport', { name: userMap[r.targetUserId]?.name || '—' })}</p>}
                {r.status === 'open' && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {m && !m.removed && <Button size="sm" variant="danger" icon={Trash2} onClick={() => act(r, 'remove')}>{t('mod.remove')}</Button>}
                    <Button size="sm" variant="secondary" icon={Ban} onClick={() => act(r, 'suspend')}>{t('mod.suspend')}</Button>
                    <Button size="sm" variant="ghost" icon={X} onClick={() => act(r, 'dismiss')}>{t('mod.dismiss')}</Button>
                  </div>
                )}
              </Card>
            </motion.div>
          )
        })
      )}
    </div>
  )
}

function PlansTab() {
  const { user } = useAuth()
  const { t, lang } = useI18n()
  const toast = useToast()
  const { map: instMap } = useInstitutionMap()
  const { data } = useCollection('planRequests', [], { sort: (a, b) => (a.status === 'pending' ? -1 : 1) - (b.status === 'pending' ? -1 : 1) || b.createdAt - a.createdAt })
  if (!data.length) return <Card><EmptyState icon={CreditCard} title={t('admin.noPlanRequests')} /></Card>
  return (
    <Card className="overflow-hidden">
      <ul className="divide-y divide-slate-100">
        {data.map((r) => (
          <li key={r.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
            <InstitutionLogo inst={instMap[r.institutionId]} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-slate-800">{instMap[r.institutionId]?.name}</p>
              <p className="text-xs text-slate-500">
                {t(`plan.${r.fromPlan}`)} → <b>{t(`plan.${r.toPlan}`)}</b> · {t(`pay.${r.method}`)} {r.reference && `· ${r.reference}`} · {fmtDate(r.createdAt, lang)}
              </p>
            </div>
            <Badge color={r.status === 'pending' ? 'amber' : r.status === 'approved' ? 'green' : 'red'}>{t(`inv.${r.status === 'approved' ? 'accepted' : r.status === 'rejected' ? 'declined' : 'pending'}`)}</Badge>
            {r.status === 'pending' && (
              <div className="flex gap-2">
                <Button size="xs" variant="success" icon={Check} onClick={async () => { await resolvePlanRequest(user, r, true); toast(t('admin.planApproved')) }}>{t('admin.confirmPayment')}</Button>
                <Button size="xs" variant="ghost" icon={X} onClick={async () => { await resolvePlanRequest(user, r, false); toast(t('admin.planRejected')) }}>{t('common.reject')}</Button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </Card>
  )
}

function NoticesTab() {
  const { user } = useAuth()
  const { t, tr, lang } = useI18n()
  const toast = useToast()
  const { data } = useCollection('notices', [], { sort: (a, b) => b.createdAt - a.createdAt })
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <div className="space-y-4">
      <Card className="p-5">
        <p className="mb-3 font-bold text-slate-900">{t('admin.newNotice')}</p>
        <Textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={t('admin.noticePh')} />
        <div className="mt-3 flex justify-end">
          <Button icon={Send} loading={busy} disabled={!text.trim()} onClick={async () => { setBusy(true); await postNotice(user, text.trim()); setText(''); setBusy(false); toast(t('admin.noticePosted')) }}>{t('admin.postNotice')}</Button>
        </div>
      </Card>
      {data.map((n) => (
        <Card key={n.id} className="flex items-start gap-3 p-5">
          <Megaphone className="mt-0.5 size-5 shrink-0 text-brand-600" />
          <div className="flex-1">
            <p className="text-slate-800">{tr(n.translations) || n.text}</p>
            <p className="mt-1 text-xs text-slate-400">{fmtDate(n.createdAt, lang)}</p>
          </div>
          <Badge color={n.active ? 'green' : 'slate'}>{n.active ? t('admin.active') : t('admin.hidden')}</Badge>
          <Button size="xs" variant="ghost" onClick={() => db.update('notices', n.id, { active: !n.active })}>{n.active ? t('admin.hide') : t('admin.show')}</Button>
        </Card>
      ))}
    </div>
  )
}

function LogTab() {
  const { t, lang } = useI18n()
  const { data } = useCollection('adminLogs', [], { sort: (a, b) => b.createdAt - a.createdAt })
  return (
    <Card className="overflow-hidden">
      <ul className="divide-y divide-slate-100">
        {data.map((l) => (
          <li key={l.id} className="flex items-center gap-3 px-5 py-3 text-sm">
            <span className="font-mono text-xs text-slate-400">{fmtDate(l.createdAt, lang)}</span>
            <Badge color="brand">{l.action}</Badge>
            <span className="flex-1 text-slate-700">{l.details}</span>
            <span className="text-xs text-slate-500">{l.adminName}</span>
          </li>
        ))}
        {data.length === 0 && <li className="p-6 text-center text-sm text-slate-500">{t('admin.noLog')}</li>}
      </ul>
    </Card>
  )
}

export default function Admin() {
  const { t } = useI18n()
  const [params, setParams] = useSearchParams()
  const { data: pendingInst } = useCollection('institutions', [['status', '==', 'pending']])
  const { data: reports } = useCollection('reports', [['status', '==', 'open']])
  const { data: planReqs } = useCollection('planRequests', [['status', '==', 'pending']])
  const tabs = [
    { id: 'overview', label: t('admin.tab.overview'), icon: LayoutDashboard },
    { id: 'institutions', label: t('admin.tab.institutions'), icon: Building2, count: pendingInst.length },
    { id: 'users', label: t('admin.tab.users'), icon: Users },
    { id: 'moderation', label: t('admin.tab.moderation'), icon: ShieldAlert, count: reports.length },
    { id: 'plans', label: t('admin.tab.plans'), icon: CreditCard, count: planReqs.length },
    { id: 'notices', label: t('admin.tab.notices'), icon: Megaphone },
    { id: 'log', label: t('admin.tab.log'), icon: ScrollText },
  ]
  const tab = tabs.some((x) => x.id === params.get('tab')) ? params.get('tab') : 'overview'
  return (
    <div>
      <PageHeader icon={ShieldCheck} title={t('admin.title')} subtitle={t('admin.subtitle')} />
      <Tabs tabs={tabs} value={tab} onChange={(v) => setParams({ tab: v }, { replace: true })} className="mb-6" />
      <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        {tab === 'overview' && <Overview />}
        {tab === 'institutions' && <InstitutionsTab />}
        {tab === 'users' && <UsersTab />}
        {tab === 'moderation' && <ModerationTab />}
        {tab === 'plans' && <PlansTab />}
        {tab === 'notices' && <NoticesTab />}
        {tab === 'log' && <LogTab />}
      </motion.div>
    </div>
  )
}
