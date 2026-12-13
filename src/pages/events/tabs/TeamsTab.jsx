import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Shuffle, Users, Send, Save, Sparkles, Building2, Languages, CheckCircle2, ShieldCheck, Plus, Pencil, Trash2, Search, UsersRound, Check } from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import { useI18n } from '../../../i18n'
import { useToast } from '../../../components/ui/Toast'
import { useEventPeople } from '../../../hooks/useEvents'
import { Card, Button, Field, Input, Select, Badge, Avatar, EmptyState, Alert, Modal } from '../../../components/ui'
import { generateMixedTeams, mixScore, teamMeta, isCustomTeam, CUSTOM_EMOJIS, CUSTOM_COLORS, TEAM_NAMES } from '../../../lib/teams'
import { saveTeams, saveCustomTeam, deleteTeam } from '../../../lib/api'
import { LANG_SHORT } from '../../../lib/config'
import { EVENT_ROLE_BADGE } from '../../../lib/constants'
import { errorText } from '../../../lib/errors'
import { cn, uniq } from '../../../lib/utils'

function TeamCard({ team, people, instMap, eventInstCount, highlight, movable, moveTo = [], onMove, onEdit, index }) {
  const { t, tr } = useI18n()
  const meta = teamMeta(team)
  const custom = isCustomTeam(team)
  const score = mixScore(team.memberIds, people)
  const fullyMixed = score.institutions >= Math.min(eventInstCount, score.size) && score.size > 1
  return (
    <motion.div layout initial={{ opacity: 0, scale: 0.95, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ delay: index * 0.05 }}>
      <Card className={cn('overflow-hidden', highlight && 'ring-2 ring-brand-500')}>
        <div className={`relative bg-gradient-to-br ${meta.color} p-4 text-white`}>
          <span className="absolute right-3 top-2 text-4xl drop-shadow">{meta.emoji}</span>
          <p className="text-xs font-bold uppercase tracking-wider text-white/80">{custom ? t('teams.custom') : t('teams.team')}</p>
          <p className="break-words pr-12 text-xl font-extrabold">{tr(meta)}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className="flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-semibold backdrop-blur"><Users className="size-3" /> {t('teams.members', { n: score.size })}</span>
            <span className="flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-semibold backdrop-blur"><Building2 className="size-3" /> {t('teams.institutions', { n: score.institutions })}</span>
            <span className="flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-semibold backdrop-blur"><Languages className="size-3" /> {t('teams.languages', { n: score.languages })}</span>
            {!custom && fullyMixed && <span className="flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-emerald-700"><CheckCircle2 className="size-3" /> {t('teams.mixed')}</span>}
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
                    {p.role !== 'participant' && <span className="shrink-0 font-semibold text-amber-700">{t('eventRole.coordinator')} ·</span>}
                    <span className="truncate">{instMap[p.institutionId]?.logo} {instMap[p.institutionId]?.name}</span>
                  </p>
                </div>
                <Badge color="slate">{LANG_SHORT[p.preferredLanguage]}</Badge>
                {movable && (
                  <select
                    aria-label={t('teams.move')}
                    value={team.nameIndex}
                    onChange={(e) => onMove(id, Number(e.target.value))}
                    className="rounded-lg border border-slate-200 bg-white px-1.5 py-1 text-xs"
                  >
                    {moveTo.map((x) => (
                      <option key={x.nameIndex} value={x.nameIndex}>{TEAM_NAMES[x.nameIndex]?.emoji} {tr(TEAM_NAMES[x.nameIndex])}</option>
                    ))}
                  </select>
                )}
              </li>
            )
          })}
        </ul>
        {onEdit && (
          <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-2.5">
            <Button size="sm" variant="ghost" icon={Pencil} onClick={() => onEdit(team)}>{t('teams.editTeam')}</Button>
          </div>
        )}
      </Card>
    </motion.div>
  )
}

// Make or change a team by hand: name, emoji, colour and the people in it
function TeamEditor({ open, team, onClose, event, people, instMap }) {
  const { user } = useAuth()
  const { t } = useI18n()
  const toast = useToast()
  const [form, setForm] = useState(null)
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  // Start from the team being edited (or an empty one) every time the editor opens
  const key = open ? team?.id || 'new' : null
  const [openedFor, setOpenedFor] = useState(null)
  if (key !== openedFor) {
    setOpenedFor(key)
    setForm(open ? { name: team?.name || '', emoji: team?.emoji || CUSTOM_EMOJIS[0], color: team?.color || CUSTOM_COLORS[0], memberIds: team?.memberIds || [] } : null)
    setQ('')
    setConfirmDelete(false)
  }
  if (!form) return null

  const all = Object.values(people).sort((a, b) => Number(b.role !== 'participant') - Number(a.role !== 'participant') || (a.name || '').localeCompare(b.name || ''))
  const shown = all.filter((p) => !q || `${p.name} ${instMap[p.institutionId]?.name || ''}`.toLowerCase().includes(q.toLowerCase()))
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const toggle = (id) => set('memberIds', form.memberIds.includes(id) ? form.memberIds.filter((x) => x !== id) : [...form.memberIds, id])

  const save = async () => {
    setBusy('save')
    try {
      await saveCustomTeam(user, event, { ...form, id: team?.id }, Object.keys(people))
      toast(team ? t('teams.customSaved') : t('teams.customCreated', { name: form.name.trim() }))
      onClose()
    } catch (e) {
      toast(errorText(t, e), 'error')
    } finally {
      setBusy('')
    }
  }
  const remove = async () => {
    setBusy('delete')
    try {
      await deleteTeam(team)
      toast(t('teams.customDeleted'))
      onClose()
    } catch (e) {
      toast(errorText(t, e), 'error')
    } finally {
      setBusy('')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={team ? t('teams.editTeam') : t('teams.newTeam')}
      size="lg"
      footer={
        <>
          {team && (confirmDelete ? (
            <Button variant="danger" icon={Trash2} loading={busy === 'delete'} onClick={remove} className="mr-auto">{t('teams.confirmDelete')}</Button>
          ) : (
            <Button variant="ghost" icon={Trash2} className="mr-auto text-rose-600 hover:bg-rose-50" onClick={() => setConfirmDelete(true)}>{t('common.delete')}</Button>
          ))}
          <Button variant="secondary" onClick={onClose}>{t('common.cancel')}</Button>
          <Button icon={Save} loading={busy === 'save'} disabled={!form.name.trim() || !form.memberIds.length} onClick={save}>{team ? t('common.save') : t('teams.createTeam')}</Button>
        </>
      }
    >
      <div className="space-y-5">
        {/* Live preview */}
        <div className={`flex items-center gap-3 rounded-2xl bg-gradient-to-br ${form.color} p-4 text-white shadow-md`}>
          <span className="text-4xl drop-shadow">{form.emoji}</span>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-white/80">{t('teams.custom')}</p>
            <p className="truncate text-xl font-extrabold">{form.name.trim() || t('teams.namePh')}</p>
            <p className="text-xs font-semibold text-white/85">{t('teams.members', { n: form.memberIds.length })}</p>
          </div>
        </div>

        <Field label={t('teams.name')} required>
          <Input value={form.name} onChange={(e) => set('name', e.target.value)} maxLength={40} placeholder={t('teams.namePh')} autoFocus />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={t('teams.emoji')}>
            <div className="flex flex-wrap gap-1.5">
              {CUSTOM_EMOJIS.map((em) => (
                <button key={em} type="button" onClick={() => set('emoji', em)} aria-pressed={form.emoji === em} className={cn('flex size-9 items-center justify-center rounded-xl text-lg transition', form.emoji === em ? 'bg-brand-100 ring-2 ring-brand-500' : 'bg-slate-100 hover:bg-slate-200')}>
                  {em}
                </button>
              ))}
            </div>
          </Field>
          <Field label={t('teams.color')}>
            <div className="flex flex-wrap gap-1.5">
              {CUSTOM_COLORS.map((c) => (
                <button key={c} type="button" onClick={() => set('color', c)} aria-pressed={form.color === c} aria-label={t('teams.color')} className={cn(`flex size-9 items-center justify-center rounded-xl bg-gradient-to-br ${c} text-white transition`, form.color === c ? 'ring-2 ring-slate-900 ring-offset-2' : 'hover:scale-105')}>
                  {form.color === c && <Check className="size-4" />}
                </button>
              ))}
            </div>
          </Field>
        </div>

        <Field label={t('teams.pickMembers', { n: form.memberIds.length })} required>
          {all.length === 0 ? (
            <p className="rounded-2xl bg-slate-50 p-4 text-center text-sm text-slate-500">{t('teams.noPeople')}</p>
          ) : (
            <div className="overflow-hidden rounded-2xl ring-1 ring-slate-200">
              <div className="border-b border-slate-100 p-2">
                <Input icon={Search} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('part.search')} className="!py-2" />
              </div>
              <ul className="scrollbar-thin max-h-72 divide-y divide-slate-100 overflow-y-auto">
                {shown.map((p) => {
                  const on = form.memberIds.includes(p.id)
                  return (
                    <li key={p.id}>
                      <label className={cn('flex cursor-pointer items-center gap-3 px-3 py-2 transition', on ? 'bg-brand-50/70' : 'hover:bg-slate-50')}>
                        <input type="checkbox" checked={on} onChange={() => toggle(p.id)} className="size-4 shrink-0 rounded accent-brand-600" />
                        <Avatar name={p.name} size="sm" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-slate-800">{p.name}</span>
                          <span className="block truncate text-xs text-slate-500">{instMap[p.institutionId]?.name}</span>
                        </span>
                        {p.role !== 'participant' && <Badge color={EVENT_ROLE_BADGE.coordinator}>{t('eventRole.coordinator')}</Badge>}
                      </label>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
          <p className="mt-1.5 text-xs text-slate-500">{t('teams.pickHint')}</p>
        </Field>
      </div>
    </Modal>
  )
}

export default function TeamsTab({ event, regs, teams, instMap, coordinator, myTeams = [] }) {
  const { user } = useAuth()
  const { t } = useI18n()
  const toast = useToast()
  const { people } = useEventPeople(event, regs)
  const [mode, setMode] = useState('count')
  const approvedCount = regs.filter((r) => r.status === 'approved').length
  const [num, setNum] = useState(Math.max(2, Math.min(4, Math.floor(approvedCount / 4) || 2)))
  const [balance, setBalance] = useState('none')
  const [onlyCheckedIn, setOnlyCheckedIn] = useState(false)
  const [draft, setDraft] = useState(null)
  const [busy, setBusy] = useState('')
  const [editing, setEditing] = useState(null) // null, 'new' or a custom team

  // The generator mixes approved participants only
  const participants = useMemo(() => Object.values(people).filter((p) => p.registered), [people])
  const pool = participants.filter((p) => !onlyCheckedIn || p.checkedIn)
  const eventInstCount = uniq(pool.map((p) => p.institutionId)).length
  const generated = teams.filter((tm) => !isCustomTeam(tm))
  const custom = teams.filter(isCustomTeam).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))
  const mixed = draft || generated
  const shown = [...mixed, ...custom]

  const generate = () => {
    const opts = mode === 'count' ? { teamCount: Number(num) } : { teamSize: Number(num) }
    setDraft(generateMixedTeams(pool, { ...opts, balanceBy: balance }))
  }
  const move = (personId, toIndex) => {
    setDraft((d) => (d || generated).map((tm) => ({ ...tm, memberIds: tm.nameIndex === toIndex ? uniq([...tm.memberIds.filter((x) => x !== personId), personId]) : tm.memberIds.filter((x) => x !== personId) })))
  }
  const save = async (publish) => {
    setBusy(publish ? 'pub' : 'save')
    try {
      await saveTeams(user, event, mixed, publish)
      setDraft(null)
      toast(publish ? t('teams.publishedToast') : t('teams.savedToast'))
    } catch (e) {
      toast(errorText(t, e), 'error')
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="space-y-6">
      {coordinator && (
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
                <option value="all">{t('teams.allApproved', { n: participants.length })}</option>
                <option value="in">{t('teams.checkedIn', { n: participants.filter((p) => p.checkedIn).length })}</option>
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

      {/* Teams made by hand: any name, any people */}
      {coordinator && (
        <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-500 text-white shadow-md">
            <UsersRound className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-bold text-slate-900">{t('teams.customTitle')}</p>
            <p className="text-sm text-slate-500">{t('teams.customText')}</p>
          </div>
          <Button icon={Plus} onClick={() => setEditing('new')}>{t('teams.newTeam')}</Button>
        </Card>
      )}

      {coordinator && !event.teamsPublished && teams.length > 0 && !draft && <Alert color="amber" icon={Users}>{t('teams.notPublished')}</Alert>}

      {shown.length === 0 ? (
        <Card>
          <EmptyState icon={Users} title={t('teams.none')} description={coordinator ? t('teams.noneOrg') : t('teams.noneText')} />
        </Card>
      ) : (
        <motion.div layout className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence>
            {shown.map((tm, i) => (
              <TeamCard
                key={tm.id || `draft-${tm.nameIndex}`}
                team={tm}
                index={i}
                people={people}
                instMap={instMap}
                eventInstCount={eventInstCount || event.institutionIds.length}
                highlight={myTeams.some((x) => x.id === tm.id)}
                movable={coordinator && !isCustomTeam(tm)}
                moveTo={mixed}
                onMove={move}
                onEdit={coordinator && isCustomTeam(tm) ? setEditing : null}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {coordinator && (
        <TeamEditor
          open={!!editing}
          team={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          event={event}
          people={people}
          instMap={instMap}
        />
      )}
    </div>
  )
}
