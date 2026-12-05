import { useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts'
import { BarChart3, Users, CalendarCheck2, Building2, CheckCircle2, Handshake, Languages, Shuffle, Smile, Download, FileText, Lock, Table2, HeartHandshake, Repeat2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../i18n'
import { useCollection } from '../hooks/useData'
import { useInstitutionMap } from '../hooks/useEvents'
import { PageHeader, Card, CardHeader, StatCard, Select, Button, Alert } from '../components/ui'
import { isAdmin, isPast } from '../lib/api'
import { planOf } from '../lib/plans'
import { feedbackSummary } from './events/tabs/FeedbackTab'
import { LANG_SHORT } from '../lib/config'
import { downloadFile, toCSV, fmtDate, uniq } from '../lib/utils'
import { nodeToPdf } from '../lib/exportPdf'

// Chart colours: validated categorical pair (brand violet + orange) for the
// two-series chart; single-series charts use the brand violet only.
const C1 = '#7c3aed'
const C2 = '#f47230'
const AXIS = { fontSize: 12, fill: '#64748b' }

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl bg-white px-3 py-2 text-sm shadow-xl ring-1 ring-slate-200">
      <p className="mb-1 font-bold text-slate-900">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="flex items-center gap-2 text-slate-600">
          <span className="size-2.5 rounded-sm" style={{ background: p.color }} />
          {p.name}: <span className="font-semibold text-slate-900">{p.value}</span>
        </p>
      ))}
    </div>
  )
}

export default function Reports() {
  const { user } = useAuth()
  const { t, lang } = useI18n()
  const admin = isAdmin(user)
  const { map: instMap, list: insts } = useInstitutionMap()
  const [scope, setScope] = useState(admin ? 'all' : user.institutionId)
  const [table, setTable] = useState(false)
  const reportRef = useRef(null)
  const { data: allEvents } = useCollection('events')
  const { data: regs } = useCollection('registrations')
  const { data: teams } = useCollection('teams')
  const { data: messages } = useCollection('messages')
  const { data: feedback } = useCollection('feedback')
  const { data: subs } = useCollection('subscriptions', [['institutionId', '==', user.institutionId || '-']], { enabled: !admin })
  const canExport = admin || planOf(subs[0]).reports

  const data = useMemo(() => {
    const events = allEvents.filter((e) => e.status !== 'cancelled' && (scope === 'all' || e.institutionIds?.includes(scope)))
    const ids = new Set(events.map((e) => e.id))
    const r = regs.filter((x) => ids.has(x.eventId) && x.status === 'approved')
    const attended = r.filter((x) => x.checkInTime)
    const tm = teams.filter((x) => ids.has(x.eventId))
    const people = Object.fromEntries(regs.map((x) => [x.userId + x.eventId, x.institutionId]))
    const mixed = tm.filter((x) => uniq(x.memberIds.map((m) => people[m + x.eventId])).length > 1)
    const msgs = messages.filter((m) => ids.has(m.eventId) && Object.values(m.translations || {}).filter(Boolean).length > 1)
    const fb = feedback.filter((f) => ids.has(f.eventId))
    const joint = events.filter((e) => e.coOrganiserIds?.length)
    const instPerEvent = events.length ? events.reduce((s, e) => s + uniq(r.filter((x) => x.eventId === e.id).map((x) => x.institutionId)).length, 0) / events.length : 0

    const perEvent = events
      .filter((e) => isPast(e) || r.some((x) => x.eventId === e.id))
      .sort((a, b) => a.startAt - b.startAt)
      .map((e) => ({
        id: e.id,
        name: e.title.length > 18 ? e.title.slice(0, 17) + '…' : e.title,
        title: e.title,
        date: fmtDate(e.startAt, lang),
        registered: r.filter((x) => x.eventId === e.id).length,
        attended: attended.filter((x) => x.eventId === e.id).length,
        institutions: uniq(r.filter((x) => x.eventId === e.id).map((x) => x.institutionId)).length,
        joint: e.coOrganiserIds?.length > 0,
        teams: tm.filter((x) => x.eventId === e.id).length,
        translated: msgs.filter((m) => m.eventId === e.id).length,
        survey: fb.filter((f) => f.eventId === e.id).length,
        organisers: e.institutionIds.map((i) => instMap[i]?.name).join(' + '),
        type: e.type,
      }))

    const byType = Object.entries(events.reduce((acc, e) => ({ ...acc, [e.type]: (acc[e.type] || 0) + 1 }), {}))
      .map(([type, n]) => ({ name: t(`eventType.${type}`), value: n }))
      .sort((a, b) => b.value - a.value)

    const pairs = {}
    for (const m of msgs) {
      for (const [l, v] of Object.entries(m.translations || {})) {
        if (v && l !== m.originalLanguage) {
          const k = `${LANG_SHORT[m.originalLanguage]} → ${LANG_SHORT[l]}`
          pairs[k] = (pairs[k] || 0) + 1
        }
      }
    }
    const langPairs = Object.entries(pairs).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)

    return {
      events,
      perEvent,
      byType,
      langPairs,
      registrations: r.length,
      attended: attended.length,
      institutions: uniq(r.map((x) => x.institutionId)).length,
      completed: events.filter(isPast).length,
      joint: joint.length,
      instPerEvent,
      mixed: mixed.length,
      translated: msgs.length,
      survey: feedbackSummary(fb),
    }
  }, [allEvents, regs, teams, messages, feedback, scope, instMap, lang, t])

  const exportCSV = () => {
    const rows = data.perEvent.map((e) => ({
      event: e.title,
      date: e.date,
      organisers: e.organisers,
      joint_event: e.joint ? 'yes' : 'no',
      registered: e.registered,
      attended: e.attended,
      institutions: e.institutions,
      mixed_teams: e.teams,
      translated_messages: e.translated,
      survey_responses: e.survey,
    }))
    downloadFile(`unityevents-report-${new Date().toISOString().slice(0, 10)}.csv`, toCSV(rows), 'text/csv;charset=utf-8')
  }

  const scopeName = scope === 'all' ? t('rep.platform') : instMap[scope]?.name

  return (
    <div>
      <PageHeader
        icon={BarChart3}
        title={t('rep.title')}
        subtitle={t('rep.subtitle')}
        actions={
          <>
            {admin && (
              <Select value={scope} onChange={(e) => setScope(e.target.value)} className="!w-56" aria-label={t('rep.scope')}>
                <option value="all">{t('rep.platform')}</option>
                {insts.filter((i) => i.status === 'approved').map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
              </Select>
            )}
            <Button variant="secondary" icon={canExport ? Download : Lock} disabled={!canExport} onClick={exportCSV}>{t('common.exportCsv')}</Button>
            <Button icon={canExport ? FileText : Lock} disabled={!canExport} onClick={() => nodeToPdf(reportRef.current, 'unityevents-report.pdf')}>{t('rep.exportPdf')}</Button>
          </>
        }
      />
      {!canExport && <Alert color="brand" icon={Lock} className="mb-6" action={<Button size="sm" variant="soft" to="/manage?tab=plan">{t('rep.upgrade')}</Button>}>{t('rep.exportLocked')}</Alert>}

      <div ref={reportRef} className="space-y-8 bg-transparent">
        <div className="hidden print:block">
          <h2 className="text-xl font-bold">UnityEvents · {scopeName}</h2>
        </div>
        <section>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-400">{t('rep.eventFigures')} · {scopeName}</h2>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard icon={Users} label={t('rep.registrations')} value={data.registrations} />
            <StatCard icon={CheckCircle2} label={t('rep.attendance')} value={data.attended} color="from-teal-400 to-emerald-500" delay={0.05} hint={data.registrations ? t('rep.attendanceRate', { n: Math.round((data.attended / data.registrations) * 100) }) : undefined} />
            <StatCard icon={Building2} label={t('rep.institutions')} value={data.institutions} color="from-sky-500 to-indigo-500" delay={0.1} />
            <StatCard icon={CalendarCheck2} label={t('rep.completed')} value={data.completed} color="from-orange-400 to-pink-500" delay={0.15} />
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-400">{t('rep.cohesionFigures')}</h2>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard icon={Handshake} label={t('rep.jointEvents')} value={data.joint} color="from-fuchsia-500 to-pink-500" />
            <StatCard icon={Building2} label={t('rep.instPerEvent')} value={Math.round(data.instPerEvent * 10) / 10} color="from-violet-500 to-purple-600" delay={0.05} />
            <StatCard icon={Shuffle} label={t('rep.mixedTeams')} value={data.mixed} color="from-amber-400 to-orange-500" delay={0.1} />
            <StatCard icon={Languages} label={t('rep.translated')} value={data.translated} color="from-cyan-400 to-blue-600" delay={0.15} />
          </div>
        </section>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.6fr_1fr]">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="h-full">
              <CardHeader title={t('rep.chartAttendance')} subtitle={t('rep.chartAttendanceSub')} icon={BarChart3} action={<Button size="xs" variant="ghost" icon={Table2} onClick={() => setTable((v) => !v)}>{table ? t('rep.chart') : t('rep.table')}</Button>} />
              <div className="p-4">
                {!data.perEvent.length ? (
                  <p className="flex h-72 items-center justify-center text-sm text-slate-500">{t('rep.noData')}</p>
                ) : table ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-xs uppercase text-slate-400">
                          <th className="py-2 font-semibold">{t('rep.event')}</th>
                          <th className="py-2 text-right font-semibold">{t('rep.registered')}</th>
                          <th className="py-2 text-right font-semibold">{t('rep.attended')}</th>
                          <th className="py-2 text-right font-semibold">{t('rep.institutions')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {data.perEvent.map((e) => (
                          <tr key={e.id}>
                            <td className="py-2 text-slate-700">{e.title}</td>
                            <td className="py-2 text-right font-semibold text-slate-900">{e.registered}</td>
                            <td className="py-2 text-right font-semibold text-slate-900">{e.attended}</td>
                            <td className="py-2 text-right text-slate-700">{e.institutions}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.perEvent} barGap={2} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                        <CartesianGrid vertical={false} stroke="#eef2f7" />
                        <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={{ stroke: '#e2e8f0' }} interval={0} angle={-12} textAnchor="end" height={50} />
                        <YAxis tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} />
                        <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(124,58,237,0.06)' }} />
                        <Legend iconType="square" wrapperStyle={{ fontSize: 12, color: '#475569' }} />
                        <Bar dataKey="registered" name={t('rep.registered')} fill={C1} radius={[4, 4, 0, 0]} maxBarSize={26} />
                        <Bar dataKey="attended" name={t('rep.attended')} fill={C2} radius={[4, 4, 0, 0]} maxBarSize={26} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
            <Card className="h-full">
              <CardHeader title={t('rep.survey')} subtitle={t('rep.surveySub', { n: data.survey.n })} icon={HeartHandshake} />
              <div className="space-y-5 p-5">
                {[
                  { label: t('fb.metSomeone'), value: data.survey.met, target: 70, icon: Users },
                  { label: t('fb.wouldAgain'), value: data.survey.again, target: 70, icon: Repeat2 },
                  { label: t('fb.easeAvg'), value: Math.round((data.survey.ease / 5) * 100), display: `${Math.round(data.survey.ease * 10) / 10}/5`, icon: Smile },
                ].map((m) => (
                  <div key={m.label}>
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 font-semibold text-slate-700"><m.icon className="size-4 text-brand-500" /> {m.label}</span>
                      <span className="font-extrabold text-slate-900">{m.display || `${m.value}%`}</span>
                    </div>
                    <div className="relative h-3 overflow-hidden rounded-full bg-slate-100">
                      <motion.div initial={{ width: 0 }} animate={{ width: `${m.value}%` }} transition={{ duration: 1 }} className="h-full rounded-full" style={{ background: C1 }} />
                      {m.target && <span className="absolute top-0 h-full w-0.5 bg-slate-900/60" style={{ left: `${m.target}%` }} title={t('rep.target')} />}
                    </div>
                    {m.target && (
                      <p className={`mt-1 text-xs font-semibold ${m.value >= m.target ? 'text-emerald-600' : 'text-amber-600'}`}>
                        {m.value >= m.target ? '✓ ' : '• '}
                        {t('rep.targetText', { n: m.target })}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {[
            { title: t('rep.byType'), data: data.byType, icon: CalendarCheck2 },
            { title: t('rep.langPairs'), subtitle: t('rep.langPairsSub'), data: data.langPairs, icon: Languages },
          ].map((c, i) => (
            <motion.div key={c.title} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.05 }}>
              <Card>
                <CardHeader title={c.title} subtitle={c.subtitle} icon={c.icon} />
                <div className="h-64 p-4">
                  {c.data.length === 0 ? (
                    <p className="flex h-full items-center justify-center text-sm text-slate-500">{t('rep.noData')}</p>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={c.data} layout="vertical" margin={{ top: 0, right: 24, left: 8, bottom: 0 }}>
                        <CartesianGrid horizontal={false} stroke="#eef2f7" />
                        <XAxis type="number" tick={AXIS} tickLine={false} axisLine={false} allowDecimals={false} />
                        <YAxis type="category" dataKey="name" tick={AXIS} tickLine={false} axisLine={false} width={96} />
                        <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(124,58,237,0.06)' }} />
                        <Bar dataKey="value" name={c.title} fill={C1} radius={[0, 4, 4, 0]} maxBarSize={22} label={{ position: 'right', fill: '#334155', fontSize: 12, fontWeight: 600 }} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
        <p className="text-xs text-slate-500">{t('rep.privacy')}</p>
      </div>
    </div>
  )
}
