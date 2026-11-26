import { useState } from 'react'
import { motion } from 'framer-motion'
import { Trophy, Plus, Trash2, Crown, Target } from 'lucide-react'
import { useI18n } from '../../../i18n'
import { useToast } from '../../../components/ui/Toast'
import { db } from '../../../lib/db'
import { Card, CardHeader, Button, Input, Select, Field, Textarea, EmptyState, Badge, Modal } from '../../../components/ui'
import { setTeamScore } from '../../../lib/api'
import { TEAM_NAMES } from '../../../lib/teams'
import { CHALLENGE_TEMPLATES } from '../../../lib/constants'
import { cn } from '../../../lib/utils'

export default function ChallengesTab({ event, teams, organiser, myTeam }) {
  const { t, tr } = useI18n()
  const toast = useToast()
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ title: '', type: 'quiz', maxPoints: 30, description: '' })
  const challenges = event.challenges || []

  const totals = teams
    .map((tm) => ({ ...tm, total: challenges.reduce((s, c) => s + (Number(tm.scores?.[c.id]) || 0), 0) }))
    .sort((a, b) => b.total - a.total)
  const max = Math.max(1, ...totals.map((x) => x.total))

  const addChallenge = async () => {
    const c = { id: `c${Date.now()}`, ...form, maxPoints: Number(form.maxPoints) || 0 }
    await db.update('events', event.id, { challenges: [...challenges, c] })
    setAdding(false)
    setForm({ title: '', type: 'quiz', maxPoints: 30, description: '' })
    toast(t('ch.added'))
  }
  const applyTemplate = (tpl) => setForm({ title: t(`ch.tpl.${tpl.key}`), type: tpl.type, maxPoints: tpl.maxPoints, description: t(`ch.tpl.${tpl.key}.desc`) })

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">{t('ch.title')}</h2>
            <p className="text-sm text-slate-500">{t('ch.subtitle')}</p>
          </div>
          {organiser && <Button icon={Plus} size="sm" onClick={() => setAdding(true)}>{t('ch.add')}</Button>}
        </div>
        {challenges.length === 0 && (
          <Card>
            <EmptyState icon={Target} title={t('ch.none')} description={t('ch.noneText')} />
          </Card>
        )}
        {challenges.map((c, i) => (
          <motion.div key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-slate-900">{c.title}</p>
                    <Badge color="brand">{t(`ch.type.${c.type}`)}</Badge>
                    <Badge color="amber">{t('ch.points', { n: c.maxPoints })}</Badge>
                  </div>
                  {c.description && <p className="mt-1 text-sm text-slate-600">{c.description}</p>}
                </div>
                {organiser && (
                  <button onClick={() => db.update('events', event.id, { challenges: challenges.filter((x) => x.id !== c.id) })} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label={t('common.delete')}>
                    <Trash2 className="size-4" />
                  </button>
                )}
              </div>
              {organiser && teams.length > 0 && (
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {teams.map((tm) => (
                    <label key={tm.id} className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm">
                      <span className="flex-1 truncate font-semibold text-slate-700">{TEAM_NAMES[tm.nameIndex]?.emoji} {tr(TEAM_NAMES[tm.nameIndex] || { en: tm.name })}</span>
                      <input
                        type="number"
                        min="0"
                        max={c.maxPoints || undefined}
                        defaultValue={tm.scores?.[c.id] ?? ''}
                        onBlur={(e) => e.target.value !== '' && setTeamScore(tm, c.id, e.target.value)}
                        className="w-20 rounded-lg border border-slate-200 px-2 py-1 text-right"
                        aria-label={t('ch.score')}
                      />
                    </label>
                  ))}
                </div>
              )}
            </Card>
          </motion.div>
        ))}
      </div>

      <Card className="h-fit overflow-hidden">
        <CardHeader title={t('ch.scoreboard')} subtitle={t('ch.scoreboardSub')} icon={Trophy} />
        {totals.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-500">{t('ch.noTeams')}</p>
        ) : (
          <ol className="space-y-3 p-5">
            {totals.map((tm, i) => {
              const meta = TEAM_NAMES[tm.nameIndex] || TEAM_NAMES[0]
              return (
                <li key={tm.id} className={cn('rounded-2xl p-3', myTeam?.id === tm.id ? 'bg-brand-50 ring-1 ring-brand-200' : 'bg-slate-50')}>
                  <div className="mb-2 flex items-center gap-2">
                    <span className={cn('flex size-7 items-center justify-center rounded-full text-xs font-extrabold', i === 0 ? 'bg-amber-400 text-white' : i === 1 ? 'bg-slate-300 text-slate-700' : i === 2 ? 'bg-orange-300 text-white' : 'bg-white text-slate-500')}>
                      {i === 0 ? <Crown className="size-4" /> : i + 1}
                    </span>
                    <span className="flex-1 truncate font-bold text-slate-800">{meta.emoji} {tr(meta)}</span>
                    <span className="font-extrabold text-slate-900">{tm.total}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${(tm.total / max) * 100}%` }} transition={{ duration: 0.9, delay: i * 0.08 }} className={`h-full rounded-full bg-gradient-to-r ${meta.color}`} />
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </Card>

      <Modal
        open={adding}
        onClose={() => setAdding(false)}
        title={t('ch.add')}
        footer={
          <>
            <Button variant="secondary" onClick={() => setAdding(false)}>{t('common.cancel')}</Button>
            <Button icon={Plus} disabled={!form.title.trim()} onClick={addChallenge}>{t('common.add')}</Button>
          </>
        }
      >
        <p className="mb-2 text-sm font-semibold text-slate-700">{t('ch.templates')}</p>
        <div className="mb-5 flex flex-wrap gap-2">
          {CHALLENGE_TEMPLATES.map((tpl) => (
            <button key={tpl.key} onClick={() => applyTemplate(tpl)} className="rounded-full bg-brand-50 px-3 py-1.5 text-sm font-semibold text-brand-700 transition hover:bg-brand-100">
              {t(`ch.tpl.${tpl.key}`)}
            </button>
          ))}
        </div>
        <div className="space-y-3">
          <Field label={t('ch.name')}>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('form.type')}>
              <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                {['quiz', 'sports', 'cultural', 'project'].map((k) => (
                  <option key={k} value={k}>{t(`ch.type.${k}`)}</option>
                ))}
              </Select>
            </Field>
            <Field label={t('ch.maxPoints')}>
              <Input type="number" min="0" value={form.maxPoints} onChange={(e) => setForm({ ...form, maxPoints: e.target.value })} />
            </Field>
          </div>
          <Field label={t('form.description')}>
            <Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
        </div>
      </Modal>
    </div>
  )
}
