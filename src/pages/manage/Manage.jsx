import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { QRCodeSVG } from 'qrcode.react'
import { Settings2, Users, KeyRound, Mail, CreditCard, Building2, Save, Check, X, RefreshCw, Copy, Search, ShieldCheck, ImagePlus, Clock, AlertTriangle, Receipt, Sparkles, Crown } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useI18n } from '../../i18n'
import { useToast } from '../../components/ui/Toast'
import { useCollection } from '../../hooks/useData'
import { useInstitutionMap } from '../../hooks/useEvents'
import { db } from '../../lib/db'
import { PageHeader, Tabs, Card, CardHeader, Button, Field, Input, Textarea, Select, Badge, Avatar, EmptyState, ProgressBar, Alert, Modal, InstitutionLogo } from '../../components/ui'
import { LogoPicker } from '../auth/forms'
import { approveMember, setMemberRole, removeMember, respondInvitation, requestPlanChange, isActiveEvent } from '../../lib/api'
import { roleOf, isPlatformAdmin } from '../../lib/roles'
import { errorText } from '../../lib/errors'
import { DISTRICTS, INSTITUTION_TYPES, ROLE_BADGE } from '../../lib/constants'
import { PLANS, PLAN_ORDER, planOf, fmtLimit, usageLevel } from '../../lib/plans'
import { LANG_LABELS } from '../../lib/config'
import { cn, fmtDate, monthKey, randomCode, resizeImage, fmtNumber } from '../../lib/utils'

function ProfileTab({ inst }) {
  const { t } = useI18n()
  const toast = useToast()
  const [form, setForm] = useState({ ...inst, instLogo: inst.logo, instColor: inst.color })
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const save = async (e) => {
    e.preventDefault()
    await db.update('institutions', inst.id, {
      name: form.name.trim(),
      type: form.type,
      district: form.district,
      description: form.description || '',
      logo: form.instLogo,
      color: form.instColor,
      logoUrl: form.logoUrl || '',
      contactName: form.contactName || '',
      contactEmail: form.contactEmail || '',
    })
    toast(t('manage.saved'))
  }
  return (
    <form onSubmit={save} className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
      <Card className="space-y-4 p-6">
        <Field label={t('inst.name')} required>
          <Input required value={form.name} onChange={(e) => set('name', e.target.value)} />
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={t('inst.type')}>
            <Select value={form.type} onChange={(e) => set('type', e.target.value)}>
              {Object.keys(INSTITUTION_TYPES).map((k) => <option key={k} value={k}>{t(`instType.${k}`)}</option>)}
            </Select>
          </Field>
          <Field label={t('inst.district')}>
            <Select value={form.district} onChange={(e) => set('district', e.target.value)}>
              {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
            </Select>
          </Field>
          <Field label={t('manage.contactName')}>
            <Input value={form.contactName || ''} onChange={(e) => set('contactName', e.target.value)} />
          </Field>
          <Field label={t('manage.contactEmail')}>
            <Input type="email" value={form.contactEmail || ''} onChange={(e) => set('contactEmail', e.target.value)} />
          </Field>
        </div>
        <Field label={t('inst.description')}>
          <Textarea rows={4} value={form.description || ''} onChange={(e) => set('description', e.target.value)} />
        </Field>
        <LogoPicker form={form} set={set} />
        <Field label={t('manage.logoUpload')} hint={t('manage.logoUploadHint')}>
          <div className="flex items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:ring-brand-300">
              <ImagePlus className="size-4" /> {t('form.upload')}
              <input type="file" accept="image/*" className="hidden" onChange={async (e) => e.target.files?.[0] && set('logoUrl', await resizeImage(e.target.files[0], 160, 160, 0.8))} />
            </label>
            {form.logoUrl && <Button type="button" size="sm" variant="ghost" onClick={() => set('logoUrl', '')}>{t('common.remove')}</Button>}
          </div>
        </Field>
        <div className="flex justify-end"><Button type="submit" icon={Save}>{t('common.save')}</Button></div>
      </Card>
      <Card className="h-fit overflow-hidden">
        <div className={`h-20 bg-gradient-to-br ${form.instColor}`} />
        <div className="-mt-9 px-5 pb-5">
          <InstitutionLogo inst={{ logo: form.instLogo, color: form.instColor, logoUrl: form.logoUrl }} size="lg" className="ring-4 ring-white" />
          <p className="mt-3 font-bold text-slate-900">{form.name}</p>
          <p className="text-xs text-slate-500">{t(`instType.${form.type}`)} · {form.district}</p>
          <p className="mt-2 text-sm text-slate-600">{form.description}</p>
          <p className="mt-4 flex items-start gap-1.5 text-xs text-slate-500"><ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-emerald-600" /> {t('manage.equalNote')}</p>
        </div>
      </Card>
    </form>
  )
}

function MembersTab({ inst }) {
  const { user } = useAuth()
  const { t, lang } = useI18n()
  const toast = useToast()
  const { data: members } = useCollection('users', [['institutionId', '==', inst.id]], { sort: (a, b) => Number(a.approved) - Number(b.approved) || a.name.localeCompare(b.name) })
  const [q, setQ] = useState('')
  const [removing, setRemoving] = useState(null)
  const pending = members.filter((m) => !m.approved)
  const list = members.filter((m) => m.approved && (!q || m.name.toLowerCase().includes(q.toLowerCase())))
  return (
    <div className="space-y-6">
      {pending.length > 0 && (
        <Card className="overflow-hidden ring-2 ring-amber-200">
          <CardHeader title={t('manage.pendingTitle')} subtitle={t('manage.pendingSub')} icon={Clock} action={<Badge color="amber">{pending.length}</Badge>} />
          <ul className="divide-y divide-slate-100">
            {pending.map((m) => (
              <motion.li key={m.id} layout className="flex flex-col gap-3 px-5 py-3 sm:flex-row sm:items-center">
                <div className="flex flex-1 items-center gap-3">
                  <Avatar name={m.name} />
                  <div>
                    <p className="font-semibold text-slate-800">{m.name}</p>
                    <p className="text-xs text-slate-500">{m.email} · {m.grade || '—'} · {LANG_LABELS[m.preferredLanguage]} · {t('manage.joined', { date: fmtDate(m.createdAt, lang) })}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="success" icon={Check} onClick={async () => { await approveMember(user, m); toast(t('manage.approved', { name: m.name })) }}>{t('common.approve')}</Button>
                  <Button size="sm" variant="ghost" icon={X} className="text-rose-600 hover:bg-rose-50" onClick={() => setRemoving(m)}>{t('common.reject')}</Button>
                </div>
              </motion.li>
            ))}
          </ul>
        </Card>
      )}
      <Card className="overflow-hidden">
        <CardHeader title={t('manage.members')} subtitle={t('manage.membersSub', { n: members.length })} icon={Users} />
        <p className="flex items-start gap-2 border-b border-slate-100 bg-brand-50/50 px-5 py-3 text-xs text-slate-600">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-brand-600" /> {t('manage.rolesNote')}
        </p>
        <div className="border-b border-slate-100 p-4">
          <Input icon={Search} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('part.search')} />
        </div>
        <ul className="divide-y divide-slate-100">
          {list.map((m) => (
            <li key={m.id} className="flex flex-col gap-3 px-5 py-3 sm:flex-row sm:items-center">
              <div className="flex flex-1 items-center gap-3">
                <Avatar name={m.name} />
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-800">{m.name} {m.id === user.id && <span className="text-xs font-normal text-slate-400">({t('common.you')})</span>}</p>
                  <p className="truncate text-xs text-slate-500">{m.email} · {LANG_LABELS[m.preferredLanguage]}{m.grade ? ` · ${m.grade}` : ''}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {m.under18 && <Badge color="blue">{t('manage.under18')}</Badge>}
                {/* You, platform admins and the person who registered the institution keep their role */}
                {m.id === user.id || isPlatformAdmin(m) || inst.coordinatorIds?.includes(m.id) ? (
                  <Badge color={ROLE_BADGE[roleOf(m)]} icon={inst.coordinatorIds?.includes(m.id) ? Crown : undefined}>{t(`role.${roleOf(m)}`)}</Badge>
                ) : (
                  <Select
                    value={roleOf(m)}
                    onChange={async (e) => {
                      try {
                        await setMemberRole(m, e.target.value)
                        toast(t(e.target.value === 'orgAdmin' ? 'manage.madeAdmin' : 'manage.madeMember', { name: m.name }))
                      } catch (err) {
                        toast(errorText(t, err), 'error')
                      }
                    }}
                    className="!w-44 !py-1.5"
                    aria-label={t('manage.role')}
                  >
                    <option value="member">{t('role.member')}</option>
                    <option value="orgAdmin">{t('role.orgAdmin')}</option>
                  </Select>
                )}
                {m.id !== user.id && !isPlatformAdmin(m) && !inst.coordinatorIds?.includes(m.id) && roleOf(m) !== 'orgAdmin' && (
                  <button onClick={() => setRemoving(m)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label={t('common.remove')}>
                    <X className="size-4" />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </Card>
      <Modal
        open={!!removing}
        onClose={() => setRemoving(null)}
        title={t('manage.removeTitle')}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRemoving(null)}>{t('common.cancel')}</Button>
            <Button variant="danger" onClick={async () => { await removeMember(removing); setRemoving(null); toast(t('manage.removed')) }}>{t('common.remove')}</Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">{t('manage.removeText', { name: removing?.name })}</p>
      </Modal>
    </div>
  )
}

function InviteTab({ inst }) {
  const { t } = useI18n()
  const toast = useToast()
  const link = `${window.location.origin}/signup?code=${inst.inviteCode}`
  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text)
      toast(t('manage.copied'))
    } catch {
      toast(text, 'info')
    }
  }
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card className="overflow-hidden">
        <div className="bg-gradient-to-br from-brand-600 via-fuchsia-500 to-orange-400 p-6 text-center text-white">
          <p className="text-sm font-semibold text-white/85">{t('manage.yourCode')}</p>
          <motion.p key={inst.inviteCode} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-2 font-mono text-5xl font-extrabold tracking-[0.25em]">{inst.inviteCode}</motion.p>
        </div>
        <div className="space-y-3 p-6">
          <p className="text-sm text-slate-600">{t('manage.inviteText')}</p>
          <div className="flex gap-2">
            <Input readOnly value={link} className="font-mono text-xs" />
            <Button variant="secondary" icon={Copy} onClick={() => copy(link)}>{t('common.copy')}</Button>
          </div>
          <Button
            variant="ghost"
            icon={RefreshCw}
            onClick={async () => {
              await db.update('institutions', inst.id, { inviteCode: randomCode(6) })
              toast(t('manage.newCode'))
            }}
          >
            {t('manage.regenerate')}
          </Button>
        </div>
      </Card>
      <Card className="flex flex-col items-center justify-center p-8 text-center">
        <div className="rounded-3xl bg-white p-4 shadow-lg ring-1 ring-slate-200">
          <QRCodeSVG value={link} size={190} fgColor="#3b0764" />
        </div>
        <p className="mt-4 font-bold text-slate-900">{t('manage.scanToJoin')}</p>
        <p className="mt-1 max-w-xs text-sm text-slate-500">{t('manage.scanToJoinText')}</p>
      </Card>
    </div>
  )
}

function InvitationsTab({ inst }) {
  const { user } = useAuth()
  const { t, lang } = useI18n()
  const toast = useToast()
  const { map: instMap } = useInstitutionMap()
  const { data: incoming } = useCollection('invitations', [['toInstitutionId', '==', inst.id]], { sort: (a, b) => b.createdAt - a.createdAt })
  const { data: outgoing } = useCollection('invitations', [['fromInstitutionId', '==', inst.id]], { sort: (a, b) => b.createdAt - a.createdAt })
  const { data: events } = useCollection('events')
  const evMap = Object.fromEntries(events.map((e) => [e.id, e]))
  const STATUS = { pending: 'amber', accepted: 'green', declined: 'red' }
  const Row = ({ v, other, actions }) => {
    const e = evMap[v.eventId]
    return (
      <li className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
        <InstitutionLogo inst={instMap[other]} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-slate-800">{e?.title || v.eventTitle}</p>
          <p className="text-xs text-slate-500">{instMap[other]?.name} · {e ? fmtDate(e.startAt, lang) : ''}</p>
        </div>
        <Badge color={STATUS[v.status]}>{t(`inv.${v.status}`)}</Badge>
        {actions}
      </li>
    )
  }
  return (
    <div className="space-y-6">
      <Card className="overflow-hidden">
        <CardHeader title={t('inv.incoming')} subtitle={t('inv.incomingSub')} icon={Mail} />
        {incoming.length === 0 ? (
          <EmptyState icon={Mail} title={t('inv.none')} />
        ) : (
          <ul className="divide-y divide-slate-100">
            {incoming.map((v) => (
              <Row
                key={v.id}
                v={v}
                other={v.fromInstitutionId}
                actions={
                  v.status === 'pending' && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="success" icon={Check} onClick={async () => { await respondInvitation(user, v, true); toast(t('inv.acceptedToast')) }}>{t('inv.accept')}</Button>
                      <Button size="sm" variant="ghost" icon={X} onClick={async () => { await respondInvitation(user, v, false); toast(t('inv.declinedToast')) }}>{t('inv.decline')}</Button>
                    </div>
                  )
                }
              />
            ))}
          </ul>
        )}
      </Card>
      <Card className="overflow-hidden">
        <CardHeader title={t('inv.outgoing')} icon={Mail} />
        {outgoing.length === 0 ? <p className="p-6 text-center text-sm text-slate-500">{t('inv.noneOut')}</p> : (
          <ul className="divide-y divide-slate-100">
            {outgoing.map((v) => <Row key={v.id} v={v} other={v.toInstitutionId} />)}
          </ul>
        )}
      </Card>
    </div>
  )
}

function PlanTab({ inst }) {
  const { user } = useAuth()
  const { t, lang } = useI18n()
  const toast = useToast()
  const { data: sub } = useCollection('subscriptions', [['institutionId', '==', inst.id]])
  const { data: members } = useCollection('users', [['institutionId', '==', inst.id]])
  const { data: events } = useCollection('events', [['hostInstitutionId', '==', inst.id]])
  const { data: requests } = useCollection('planRequests', [['institutionId', '==', inst.id]], { sort: (a, b) => b.createdAt - a.createdAt })
  const [choosing, setChoosing] = useState(null)
  const [method, setMethod] = useState('bank')
  const [reference, setReference] = useState('')
  const s = sub[0]
  const plan = planOf(s)
  const used = { members: members.length, activeEvents: events.filter(isActiveEvent).length, translations: s?.usage?.[monthKey()]?.translated || 0 }
  const pendingReq = requests.find((r) => r.status === 'pending')

  const meters = [
    { k: 'members', label: t('plan.members') },
    { k: 'activeEvents', label: t('plan.activeEvents') },
    { k: 'translations', label: t('plan.translationsMonth') },
  ]

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-slate-500">{t('plan.current')}</p>
            <p className="text-2xl font-extrabold text-slate-900">{t(`plan.${plan.id}`)}</p>
          </div>
          {s?.renewalDate && plan.id !== 'free' && <Badge color="slate">{t('plan.renews', { date: fmtDate(s.renewalDate, lang) })}</Badge>}
        </div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {meters.map(({ k, label }) => {
            const lvl = usageLevel(used[k], plan[k])
            return (
              <div key={k} className="rounded-2xl bg-slate-50 p-4">
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-700">{label}</span>
                  <span className="font-bold text-slate-900">{fmtNumber(used[k], lang)} / {fmtLimit(plan[k])}</span>
                </div>
                <ProgressBar value={used[k]} max={plan[k]} label={label} />
                {lvl.level !== 'ok' && (
                  <p className={cn('mt-2 flex items-center gap-1 text-xs font-semibold', lvl.level === 'full' ? 'text-rose-600' : 'text-amber-600')}>
                    <AlertTriangle className="size-3.5" /> {lvl.level === 'full' ? t('plan.full') : t('plan.warn', { pct: lvl.pct })}
                  </p>
                )}
              </div>
            )
          })}
        </div>
        <p className="mt-4 flex items-start gap-1.5 text-xs text-slate-500"><Sparkles className="mt-0.5 size-3.5 shrink-0 text-brand-500" /> {t('plan.fairNote')}</p>
      </Card>

      {pendingReq && <Alert color="amber" icon={Clock} title={t('plan.pendingTitle', { plan: t(`plan.${pendingReq.toPlan}`) })}>{t('plan.pendingText')}</Alert>}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {PLAN_ORDER.map((id, i) => {
          const p = PLANS[id]
          const current = plan.id === id
          return (
            <motion.div key={id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
              <Card className={cn('relative flex h-full flex-col overflow-hidden p-5', current && 'ring-2 ring-brand-500')}>
                <div className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${p.color}`} />
                <p className="font-extrabold text-slate-900">{t(`plan.${id}`)}</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">
                  {p.price === null ? t('plan.onRequest') : p.price === 0 ? t('plan.freePrice') : `LKR ${fmtNumber(p.price, lang)}`}
                  {p.price > 0 && <span className="text-sm font-semibold text-slate-500"> / {t('plan.month')}</span>}
                </p>
                <ul className="mt-3 flex-1 space-y-1.5 text-sm text-slate-600">
                  <li>✓ {t('plan.f.members', { n: fmtLimit(p.members) })}</li>
                  <li>✓ {t('plan.f.events', { n: fmtLimit(p.activeEvents) })}</li>
                  <li>✓ {t('plan.f.translations', { n: fmtLimit(p.translations) })}</li>
                  <li>✓ {t('plan.f.cohesion')}</li>
                  {p.reports && <li>✓ {t('plan.f.reports')}</li>}
                </ul>
                <Button className="mt-4" variant={current ? 'secondary' : 'primary'} disabled={current || !!pendingReq} onClick={() => setChoosing(id)}>
                  {current ? t('plan.currentBtn') : t('plan.choose')}
                </Button>
              </Card>
            </motion.div>
          )
        })}
      </div>

      {s?.receipts?.length > 0 && (
        <Card className="overflow-hidden">
          <CardHeader title={t('plan.receipts')} icon={Receipt} />
          <ul className="divide-y divide-slate-100">
            {s.receipts.map((r) => (
              <li key={r.id} className="flex items-center justify-between px-5 py-3 text-sm">
                <span className="font-mono font-semibold text-slate-700">{r.id}</span>
                <span className="text-slate-500">{t(`plan.${r.plan}`)} · {t(`pay.${r.method}`)}</span>
                <span className="font-semibold text-slate-800">LKR {fmtNumber(r.amount, lang)}</span>
                <span className="text-slate-500">{fmtDate(r.paidAt, lang)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Modal
        open={!!choosing}
        onClose={() => setChoosing(null)}
        title={t('plan.changeTo', { plan: choosing ? t(`plan.${choosing}`) : '' })}
        footer={
          <>
            <Button variant="secondary" onClick={() => setChoosing(null)}>{t('common.cancel')}</Button>
            <Button
              icon={CreditCard}
              onClick={async () => {
                const res = await requestPlanChange(user, inst.id, choosing, method, reference)
                setChoosing(null)
                toast(res === 'done' ? t('plan.changed') : t('plan.requested'))
              }}
            >
              {choosing && PLANS[choosing].price === 0 ? t('plan.downgrade') : t('plan.request')}
            </Button>
          </>
        }
      >
        {choosing && PLANS[choosing].price === 0 ? (
          <p className="text-sm text-slate-600">{t('plan.downgradeText')}</p>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">{t('plan.payText')}</p>
            <Field label={t('plan.method')}>
              <Select value={method} onChange={(e) => setMethod(e.target.value)}>
                <option value="bank">{t('pay.bank')}</option>
                <option value="invoice">{t('pay.invoice')}</option>
                <option value="payhere">{t('pay.payhere')}</option>
              </Select>
            </Field>
            <Field label={t('plan.reference')} hint={t('plan.referenceHint')}>
              <Input value={reference} onChange={(e) => setReference(e.target.value)} />
            </Field>
            <Alert color="blue" icon={ShieldCheck}>{t('plan.ownerAccount')}</Alert>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default function Manage() {
  const { institution } = useAuth()
  const { t } = useI18n()
  const [params, setParams] = useSearchParams()
  const { data: members } = useCollection('users', [['institutionId', '==', institution?.id || '-']])
  const { data: incoming } = useCollection('invitations', [['toInstitutionId', '==', institution?.id || '-']])
  if (!institution) return <Card><EmptyState icon={Building2} title={t('manage.noInst')} /></Card>
  const tabs = [
    { id: 'profile', label: t('manage.tab.profile'), icon: Building2 },
    { id: 'members', label: t('manage.tab.members'), icon: Users, count: members.filter((m) => !m.approved).length },
    { id: 'invite', label: t('manage.tab.invite'), icon: KeyRound },
    { id: 'invitations', label: t('manage.tab.invitations'), icon: Mail, count: incoming.filter((v) => v.status === 'pending').length },
    { id: 'plan', label: t('manage.tab.plan'), icon: CreditCard },
  ]
  const tab = tabs.some((x) => x.id === params.get('tab')) ? params.get('tab') : 'profile'
  return (
    <div>
      <PageHeader icon={Settings2} title={institution.name} subtitle={t('manage.subtitle')} />
      {institution.status === 'pending' && <Alert color="amber" icon={Clock} title={t('dash.instPendingTitle')} className="mb-6">{t('dash.instPendingText')}</Alert>}
      <Tabs tabs={tabs} value={tab} onChange={(v) => setParams({ tab: v }, { replace: true })} className="mb-6" />
      <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        {tab === 'profile' && <ProfileTab inst={institution} />}
        {tab === 'members' && <MembersTab inst={institution} />}
        {tab === 'invite' && <InviteTab inst={institution} />}
        {tab === 'invitations' && <InvitationsTab inst={institution} />}
        {tab === 'plan' && <PlanTab inst={institution} />}
      </motion.div>
    </div>
  )
}
