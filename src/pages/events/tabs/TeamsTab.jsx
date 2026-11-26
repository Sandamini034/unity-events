import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Shuffle, Users, Send, Save, Sparkles, Building2, Languages, CheckCircle2, ShieldCheck } from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import { useI18n } from '../../../i18n'
import { useToast } from '../../../components/ui/Toast'
import { useUserMap } from '../../../hooks/useEvents'
import { Card, Button, Field, Input, Select, Badge, Avatar, EmptyState, Alert, InstitutionLogo } from '../../../components/ui'
import { generateMixedTeams, mixScore, TEAM_NAMES } from '../../../lib/teams'
import { saveTeams } from '../../../lib/api'
import { LANG_SHORT } from '../../../lib/config'
import { cn, uniq } from '../../../lib/utils'

function TeamCard({ team, people, instMap, eventInstCount, highlight, editable, allTeams, onMove, index }) {
  const { t, tr } = useI18n()
  const meta = TEAM_NAMES[team.nameIndex] || TEAM_NAMES[0]
  const score = mixScore(team.memberIds, people)
  const fullyMixed = score.institutions >= Math.min(eventInstCount, score.size) && score.size > 1
  return (
    <motion.div layout initial={{ opacity: 0, scale: 0.95, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ delay: index * 0.05 }}>
      <Card className={cn('overflow-hidden', highlight && 'ring-2 ring-brand-500')}>
        <div className={`relative bg-gradient-to-br ${meta.color} p-4 text-white`}>
          <span className="absolute right-3 top-2 text-4xl drop-shadow">{meta.emoji}</span>
          <p className="text-xs font-bold uppercase tracking-wider text-white/80">{t('teams.team')}</p>
          <p className="text-xl font-extrabold">{tr(meta)}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className="flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-semibold backdrop-blur"><Building2 className="size-3" /> {t('teams.institutions', { n: score.institutions })}</span>
            <span className="flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-semibold backdrop-blur"><Languages className="size-3" /> {t('teams.languages', { n: score.languages })}</span>
            {fullyMixed && <span className="flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-emerald-700"><CheckCircle2 className="size-3" /> {t('teams.mixed')}</span>}
          </div>
          {highlight && <Badge color="brand" className="absolute bottom-3 right-3 bg-white">{t('teams.yours')}</Badge>}
        </div>
        <ul className="divide-y divide-slate-100">
          {team.memberIds.map((id) => {
            const p = people[id]
            if (!p) return null
            return (
              <li key={id} className="flex items-center gap-3 px-4 py-2.5">
                <Avatar name={p.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-800">{p.name}</p>
                  <p className="flex items-center gap-1 truncate text-xs text-slate-500">
                    {instMap[p.institutionId]?.logo} {instMap[p.institutionId]?.name}
                  </p>
                </div>
                <Badge color="slate">{LANG_SHORT[p.preferredLanguage]}</Badge>
                {editable && (
                  <select
                    aria-label={t('teams.move')}
                    value={team.nameIndex}
                    onChange={(e) => onMove(id, Number(e.target.value))}
                    className="rounded-lg border border-slate-200 bg-white px-1.5 py-1 text-xs"
                  >
                    {allTeams.map((x) => (
                      <option key={x.nameIndex} value={x.nameIndex}>{TEAM_NAMES[x.nameIndex]?.emoji} {tr(TEAM_NAMES[x.nameIndex])}</option>
                    ))}
                  </select>
                )}
              </li>
            )
          })}
        </ul>
      </Card>
    </motion.div>
  )
}

export default function TeamsTab({ event, regs, teams, instMap, organiser, role }) {
  const { user } = useAuth()
  const { t } = useI18n()
  const toast = useToast()
  const approved = regs.filter((r) => r.status === 'approved')
  const instIds = uniq(approved.map((r) => r.institutionId)).slice(0, 30)
  const { map: users } = useUserMap(instIds.length ? [['institutionId', 'in', instIds]] : [['institutionId', '==', '-']])
  const [mode, setMode] = useState('count')
  const [num, setNum] = useState(Math.max(2, Math.min(4, Math.floor(approved.length / 4) || 2)))
  const [balance, setBalance] = useState('none')
  const [onlyCheckedIn, setOnlyCheckedIn] = useState(false)
  const [draft, setDraft] = useState(null)
  const [busy, setBusy] = useState('')

  const people = useMemo(() => {
    const out = {}
    for (const r of approved) {
      const u = users[r.userId]
      out[r.userId] = { id: r.userId, name: r.userName || u?.name, institutionId: r.institutionId, preferredLanguage: u?.preferredLanguage || 'en', grade: u?.grade, checkedIn: !!r.checkInTime }
    }
    return out
  }, [approved, users])

  const pool = Object.values(people).filter((p) => !onlyCheckedIn || p.checkedIn)
  const eventInstCount = uniq(pool.map((p) => p.institutionId)).length
  const shown = draft || teams
  const canEdit = organiser && (role === 'lead' || role === 'admin')

  const generate = () => {
    const opts = mode === 'count' ? { teamCount: Number(num) } : { teamSize: Number(num) }
    setDraft(generateMixedTeams(pool, { ...opts, balanceBy: balance }))
  }
  const move = (personId, toIndex) => {
    setDraft((d) => (d || teams).map((tm) => ({ ...tm, memberIds: tm.nameIndex === toIndex ? uniq([...tm.memberIds.filter((x) => x !== personId), personId]) : tm.memberIds.filter((x) => x !== personId) })))
  }
  const save = async (publish) => {
    setBusy(publish ? 'pub' : 'save')
    await saveTeams(user, event, draft || teams, publish)
    setDraft(null)
    setBusy('')
    toast(publish ? t('teams.publishedToast') : t('teams.savedToast'))
  }

  return (
    <div className="space-y-6">
      {canEdit && (
        <Card className="overflow-hidden">
          <div className="flex flex-col gap-1 bg-gradient-to-r from-brand-600 via-fuchsia-500 to-orange-400 p-5 text-white sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="flex items-center gap-2 text-lg font-extrabold"><Sparkles className="size-5" /> {t('teams.generator')}</p>
              <p className="text-sm text-white/90">{t('teams.generatorText')}</p>
            </div>
            <Badge color="slate" icon={ShieldCheck} className="self-start bg-white/90">{t('teams.noEthnicity')}</Badge>
          </div>
          <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
            <Field label={t('teams.mode')}>
              <Select value={mode} onChange={(e) => setMode(e.target.value)}>
                <option value="count">{t('teams.byCount')}</option>
                <option value="size">{t('teams.bySize')}</option>
              </Select>
            </Field>
            <Field label={mode === 'count' ? t('teams.count') : t('teams.size')}>
              <Input type="number" min="1" max="50" value={num} onChange={(e) => setNum(e.target.value)} />
            </Field>
            <Field label={t('teams.balance')}>
              <Select value={balance} onChange={(e) => setBalance(e.target.value)}>
                <option value="none">{t('teams.balanceNone')}</option>
                <option value="grade">{t('teams.balanceGrade')}</option>
              </Select>
            </Field>
            <Field label={t('teams.who')}>
              <Select value={onlyCheckedIn ? 'in' : 'all'} onChange={(e) => setOnlyCheckedIn(e.target.value === 'in')}>
                <option value="all">{t('teams.allApproved', { n: Object.keys(people).length })}</option>
                <option value="in">{t('teams.checkedIn', { n: Object.values(people).filter((p) => p.checkedIn).length })}</option>
              </Select>
            </Field>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-5 py-4">
            <p className="text-sm text-slate-500">{draft ? t('teams.draftNote') : t('teams.howItWorks')}</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" icon={Shuffle} onClick={generate} disabled={pool.length < 2}>{draft ? t('teams.reshuffle') : t('teams.generate')}</Button>
              {(draft || teams.length > 0) && (
                <>
                  <Button variant="secondary" icon={Save} loading={busy === 'save'} onClick={() => save(false)}>{t('teams.saveDraft')}</Button>
                  <Button icon={Send} loading={busy === 'pub'} onClick={() => save(true)}>{t('teams.publish')}</Button>
                </>
              )}
            </div>
          </div>
        </Card>
      )}

      {organiser && !event.teamsPublished && teams.length > 0 && !draft && <Alert color="amber" icon={Users}>{t('teams.notPublished')}</Alert>}

      {shown.length === 0 ? (
        <Card>
          <EmptyState icon={Users} title={t('teams.none')} description={organiser ? t('teams.noneOrg') : t('teams.noneText')} />
        </Card>
      ) : (
        <motion.div layout className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence>
            {shown.map((tm, i) => (
              <TeamCard
                key={tm.id || tm.nameIndex}
                team={tm}
                index={i}
                people={people}
                instMap={instMap}
                eventInstCount={eventInstCount || event.institutionIds.length}
                highlight={tm.memberIds.includes(user.id)}
                editable={canEdit}
                allTeams={shown}
                onMove={move}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  )
}
