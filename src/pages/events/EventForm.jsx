import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Sparkles,
  CalendarClock,
  Users,
  ListChecks,
  Palette,
  Accessibility,
  Plus,
  Trash2,
  Save,
  Handshake,
  HeartHandshake,
  BookOpen,
  AlertTriangle,
  ImagePlus,
  X,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useI18n } from '../../i18n'
import { useToast } from '../../components/ui/Toast'
import { useInstitutionMap } from '../../hooks/useEvents'
import { db } from '../../lib/db'
import { Button, Card, CardHeader, Field, Input, Select, Textarea, Toggle, PageHeader, PageLoader, Badge, Alert, InstitutionLogo } from '../../components/ui'
import { EventBanner } from '../../components/events/EventCard'
import { createEvent, updateEvent } from '../../lib/api'
import { isEventCoordinator, canCreateEvents } from '../../lib/roles'
import { BANNERS, EVENT_TYPES } from '../../lib/constants'
import { FESTIVALS } from '../../lib/festivals'
import { cn, fromLocalInput, toLocalInput, resizeImage, DAY } from '../../lib/utils'
import { errorText } from '../../lib/errors'

const SENSITIVE = /(relig|ethnic|race|caste|nationality|ආගම|ජාති|කුල|மதம்|இன|சாதி)/i
const EMOJIS = ['🏃', '🏏', '⚽', '🏐', '🎭', '🎶', '💃', '🧠', '🔬', '🤖', '🎨', '📚', '🍚', '🪔', '🏮', '🎄', '🌊', '🌱', '🤝', '🎉']

function blank() {
  const start = new Date(Date.now() + 14 * DAY)
  start.setHours(9, 0, 0, 0)
  return {
    title: '',
    type: 'sports',
    description: '',
    startAt: start.getTime(),
    endAt: start.getTime() + 7 * 3600000,
    venue: '',
    mapUrl: '',
    deadline: start.getTime() - 5 * DAY,
    limit: 100,
    audience: 'institution',
    visibleTo: [],
    inviteInstitutionIds: [],
    registrationMode: 'individual',
    autoApprove: false,
    customQuestions: [],
    schedule: [],
    banner: 'sunset',
    bannerEmoji: '🏃',
    bannerUrl: '',
    accessibility: '',
    hasGuide: false,
    guide: { about: '', wear: '', customs: '', food: '' },
    festivalId: '',
    volunteersNeeded: false,
    volunteerRoles: [],
    tasks: [],
    challenges: [],
  }
}

function Section({ icon, title, subtitle, children, delay = 0 }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}>
      <Card>
        <CardHeader icon={icon} title={title} subtitle={subtitle} />
        <div className="space-y-4 p-5">{children}</div>
      </Card>
    </motion.div>
  )
}

export default function EventForm() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const copyId = params.get('copy')
  const { user } = useAuth()
  const { t, tr } = useI18n()
  const toast = useToast()
  const navigate = useNavigate()
  const { list: institutions, map: instMap } = useInstitutionMap()
  const [form, setForm] = useState(null)
  const [original, setOriginal] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  useEffect(() => {
    const sourceId = id || copyId
    if (!sourceId) {
      setForm(blank())
      return
    }
    db.get('events', sourceId).then(async (e) => {
      if (!e) return navigate('/events')
      const base = { ...blank(), ...e, hasGuide: !!e.guide?.about, guide: e.guide || blank().guide, inviteInstitutionIds: [] }
      if (copyId) {
        // Copy a past event as a template: keep the plan, clear dates and people
        const start = new Date(Date.now() + 14 * DAY)
        start.setHours(new Date(e.startAt).getHours(), new Date(e.startAt).getMinutes(), 0, 0)
        const len = (e.endAt || e.startAt) - e.startAt
        Object.assign(base, {
          title: `${e.title} (${t('form.copy')})`,
          startAt: start.getTime(),
          endAt: start.getTime() + len,
          deadline: start.getTime() - 5 * DAY,
          results: [],
          // Tasks are copied as fresh tasks for your institution (they move to the Tasks tab on first open)
          tasks: [...(e.tasks || []), ...(await db.list('tasks', [['eventId', '==', copyId]]).catch(() => []))].map((x, i) => ({
            id: `t${Date.now() + i}`,
            title: x.title,
            institutionId: user.institutionId,
            done: false,
          })),
          visibleTo: [],
        })
        delete base.id
      } else {
        setOriginal(e)
      }
      setForm(base)
    })
  }, [id, copyId]) // eslint-disable-line react-hooks/exhaustive-deps

  const others = useMemo(() => institutions.filter((i) => i.status === 'approved' && i.id !== user.institutionId), [institutions, user.institutionId])

  if (!form) return <PageLoader />
  // Event coordinators edit the event; only institution admins create (or duplicate) events
  if (original ? !isEventCoordinator(original, user) : !canCreateEvents(user)) {
    return <Alert color="red" icon={AlertTriangle} title={t('form.noPermission')} />
  }

  const toggleIn = (key, val) => set(key, form[key].includes(val) ? form[key].filter((x) => x !== val) : [...form[key], val])

  const setQuestion = (i, patch) =>
    set(
      'customQuestions',
      form.customQuestions.map((q, j) => {
        if (j !== i) return q
        const next = { ...q, ...patch }
        next.sensitive = SENSITIVE.test(next.label || '')
        if (next.sensitive) next.required = false // cannot be compulsory (F5)
        return next
      }),
    )

  const pickFestival = (fid) => {
    const f = FESTIVALS.find((x) => x.id === fid)
    set('festivalId', fid)
    if (f) set('guide', { about: f.about.en, wear: f.wear.en, customs: f.customs.en, food: f.food.en })
  }

  const onBanner = async (file) => {
    if (!file) return
    try {
      set('bannerUrl', await resizeImage(file, 1200, 500, 0.72))
    } catch {
      toast(t('err.generic'), 'error')
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.endAt && form.endAt < form.startAt) return setError(t('form.errEnd'))
    if (form.deadline && form.deadline > form.startAt) return setError(t('form.errDeadline'))
    setBusy(true)
    const data = {
      title: form.title.trim(),
      type: form.type,
      description: form.description.trim(),
      startAt: form.startAt,
      endAt: form.endAt,
      venue: form.venue.trim(),
      mapUrl: form.mapUrl.trim(),
      deadline: form.deadline,
      limit: Number(form.limit) || 0,
      audience: form.audience,
      visibleTo: form.audience === 'invited' ? form.visibleTo : [],
      registrationMode: form.registrationMode,
      autoApprove: form.autoApprove,
      customQuestions: form.customQuestions.filter((q) => q.label?.trim()),
      schedule: form.schedule.filter((s) => s.title?.trim()).sort((a, b) => a.time.localeCompare(b.time)),
      banner: form.banner,
      bannerEmoji: form.bannerEmoji,
      bannerUrl: form.bannerUrl || '',
      accessibility: form.accessibility.trim(),
      guide: form.hasGuide ? form.guide : null,
      festivalId: form.hasGuide ? form.festivalId : '',
      volunteersNeeded: form.volunteersNeeded,
      volunteerRoles: form.volunteersNeeded ? form.volunteerRoles.filter(Boolean) : [],
      tasks: form.tasks || [],
      challenges: form.challenges || [],
    }
    try {
      if (original) {
        await updateEvent(user, original, data)
        toast(t('form.saved'))
        navigate(`/events/${original.id}`)
      } else {
        const newId = await createEvent(user, { ...data, inviteInstitutionIds: form.inviteInstitutionIds })
        toast(t('form.created'))
        navigate(`/events/${newId}`)
      }
    } catch (err) {
      setError(errorText(t, err))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-4xl pb-24">
      <PageHeader icon={Sparkles} title={original ? t('form.editTitle') : t('form.createTitle')} subtitle={t('form.subtitle')} />

      <div className="space-y-6">
        {/* Preview */}
        <Card className="overflow-hidden">
          <EventBanner event={form} tall>
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/50 to-transparent p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-white/80">{t(`eventType.${form.type}`)}</p>
              <p className="text-2xl font-extrabold text-white drop-shadow">{form.title || t('form.titlePh')}</p>
            </div>
          </EventBanner>
        </Card>

        <Section icon={Sparkles} title={t('form.basics')}>
          <Field label={t('form.title')} required>
            <Input required value={form.title} onChange={(e) => set('title', e.target.value)} placeholder={t('form.titlePh')} maxLength={90} />
          </Field>
          <Field label={t('form.type')}>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {Object.entries(EVENT_TYPES).map(([k, v]) => (
                <button
                  type="button"
                  key={k}
                  onClick={() => {
                    set('type', k)
                    if (!form.bannerUrl) set('bannerEmoji', v.emoji)
                  }}
                  className={cn('flex items-center gap-2.5 rounded-2xl p-3 text-left text-sm font-semibold transition', form.type === k ? 'bg-brand-50 text-brand-800 ring-2 ring-brand-500' : 'bg-slate-50 text-slate-700 hover:bg-slate-100')}
                >
                  <span className={`flex size-8 items-center justify-center rounded-xl bg-gradient-to-br ${v.color} text-white`}>
                    <v.icon className="size-4" />
                  </span>
                  {t(`eventType.${k}`)}
                </button>
              ))}
            </div>
          </Field>
          <Field label={t('form.description')} required>
            <Textarea required rows={4} value={form.description} onChange={(e) => set('description', e.target.value)} placeholder={t('form.descriptionPh')} />
          </Field>
        </Section>

        <Section icon={CalendarClock} title={t('form.whenWhere')} delay={0.05}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label={t('form.start')} required>
              <Input type="datetime-local" required value={toLocalInput(form.startAt)} onChange={(e) => set('startAt', fromLocalInput(e.target.value))} />
            </Field>
            <Field label={t('form.end')}>
              <Input type="datetime-local" value={toLocalInput(form.endAt)} onChange={(e) => set('endAt', fromLocalInput(e.target.value))} />
            </Field>
            <Field label={t('form.venue')} required>
              <Input required value={form.venue} onChange={(e) => set('venue', e.target.value)} placeholder={t('form.venuePh')} />
            </Field>
            <Field label={t('form.map')} hint={t('common.optional')}>
              <Input type="url" value={form.mapUrl} onChange={(e) => set('mapUrl', e.target.value)} placeholder="https://maps.google.com/?q=..." />
            </Field>
          </div>
        </Section>

        <Section icon={Users} title={t('form.registration')} delay={0.1}>
          <Field label={t('form.audience')}>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {['institution', 'invited', 'public'].map((a) => (
                <button
                  type="button"
                  key={a}
                  onClick={() => set('audience', a)}
                  className={cn('rounded-2xl p-3 text-left transition', form.audience === a ? 'bg-brand-50 ring-2 ring-brand-500' : 'bg-slate-50 hover:bg-slate-100')}
                >
                  <p className="text-sm font-bold text-slate-800">{t(`audience.${a}`)}</p>
                  <p className="text-xs text-slate-500">{t(`audience.${a}.hint`)}</p>
                </button>
              ))}
            </div>
          </Field>
          {form.audience === 'invited' && (
            <Field label={t('form.shareWith')}>
              <div className="flex flex-wrap gap-2">
                {others.map((i) => (
                  <button
                    type="button"
                    key={i.id}
                    onClick={() => toggleIn('visibleTo', i.id)}
                    className={cn('flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-sm font-semibold transition', form.visibleTo.includes(i.id) ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200')}
                  >
                    <InstitutionLogo inst={i} size="sm" className="!size-7 !rounded-full !text-sm" /> {i.name}
                  </button>
                ))}
              </div>
            </Field>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label={t('form.limit')} hint={t('form.limitHint')}>
              <Input type="number" min="0" value={form.limit} onChange={(e) => set('limit', e.target.value)} />
            </Field>
            <Field label={t('form.deadline')}>
              <Input type="datetime-local" value={toLocalInput(form.deadline)} onChange={(e) => set('deadline', fromLocalInput(e.target.value))} />
            </Field>
            <Field label={t('form.mode')}>
              <Select value={form.registrationMode} onChange={(e) => set('registrationMode', e.target.value)}>
                {['individual', 'team', 'institution'].map((m) => (
                  <option key={m} value={m}>{t(`regMode.${m}`)}</option>
                ))}
              </Select>
            </Field>
          </div>
          <Toggle checked={form.autoApprove} onChange={(v) => set('autoApprove', v)} label={t('form.autoApprove')} description={t('form.autoApproveHint')} />

          <div className="rounded-2xl bg-slate-50 p-4">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-slate-800">{t('form.questions')}</p>
                <p className="text-xs text-slate-500">{t('form.questionsHint')}</p>
              </div>
              <Button type="button" size="sm" variant="secondary" icon={Plus} onClick={() => set('customQuestions', [...form.customQuestions, { id: `q${Date.now()}`, label: '', type: 'text', required: false, options: [] }])}>
                {t('common.add')}
              </Button>
            </div>
            <div className="space-y-3">
              {form.customQuestions.map((q, i) => (
                <div key={q.id} className="rounded-xl bg-white p-3 ring-1 ring-slate-200">
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input value={q.label} onChange={(e) => setQuestion(i, { label: e.target.value })} placeholder={t('form.questionPh')} className="flex-1" />
                    <Select value={q.type} onChange={(e) => setQuestion(i, { type: e.target.value })} className="sm:w-36">
                      <option value="text">{t('form.qText')}</option>
                      <option value="select">{t('form.qSelect')}</option>
                    </Select>
                    <button type="button" onClick={() => set('customQuestions', form.customQuestions.filter((_, j) => j !== i))} className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label={t('common.remove')}>
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                  {q.type === 'select' && (
                    <Input className="mt-2" value={(q.options || []).join(', ')} onChange={(e) => setQuestion(i, { options: e.target.value.split(',').map((s) => s.trim()) })} placeholder={t('form.optionsPh')} />
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <Toggle checked={!!q.required} disabled={q.sensitive} onChange={(v) => setQuestion(i, { required: v })} label={t('form.required')} />
                    {q.sensitive && <Badge color="amber" icon={AlertTriangle}>{t('form.sensitive')}</Badge>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Section>

        {!original && (
          <Section icon={Handshake} title={t('form.coOrganisers')} subtitle={t('form.coOrganisersHint')} delay={0.12}>
            <div className="flex flex-wrap gap-2">
              {others.map((i) => (
                <button
                  type="button"
                  key={i.id}
                  onClick={() => toggleIn('inviteInstitutionIds', i.id)}
                  className={cn('flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-sm font-semibold transition', form.inviteInstitutionIds.includes(i.id) ? 'bg-gradient-to-r from-brand-600 to-fuchsia-500 text-white shadow-md' : 'bg-slate-100 text-slate-700 hover:bg-slate-200')}
                >
                  <InstitutionLogo inst={i} size="sm" className="!size-7 !rounded-full !text-sm" /> {i.name}
                  <span className="text-xs opacity-75">· {i.district}</span>
                </button>
              ))}
            </div>
          </Section>
        )}

        <Section icon={ListChecks} title={t('form.schedule')} subtitle={t('form.scheduleHint')} delay={0.14}>
          <div className="space-y-2">
            {form.schedule.map((s, i) => (
              <div key={i} className="flex gap-2">
                <Input type="time" value={s.time} onChange={(e) => set('schedule', form.schedule.map((x, j) => (j === i ? { ...x, time: e.target.value } : x)))} className="w-32" />
                <Input value={s.title} onChange={(e) => set('schedule', form.schedule.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} placeholder={t('form.scheduleItemPh')} className="flex-1" />
                <button type="button" onClick={() => set('schedule', form.schedule.filter((_, j) => j !== i))} className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label={t('common.remove')}>
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
          </div>
          <Button type="button" size="sm" variant="secondary" icon={Plus} onClick={() => set('schedule', [...form.schedule, { time: '09:00', title: '' }])}>
            {t('form.addItem')}
          </Button>
        </Section>

        <Section icon={Palette} title={t('form.look')} delay={0.16}>
          <Field label={t('form.banner')}>
            <div className="flex flex-wrap gap-2">
              {Object.entries(BANNERS).map(([k, cls]) => (
                <button type="button" key={k} aria-label={k} onClick={() => set('banner', k)} className={cn('h-12 w-20 rounded-xl bg-gradient-to-br transition', cls, form.banner === k ? 'ring-2 ring-slate-900 ring-offset-2' : 'hover:scale-105')} />
              ))}
            </div>
          </Field>
          <Field label={t('form.emoji')}>
            <div className="flex flex-wrap gap-1.5">
              {EMOJIS.map((em) => (
                <button type="button" key={em} onClick={() => set('bannerEmoji', em)} className={cn('flex size-10 items-center justify-center rounded-xl text-xl transition', form.bannerEmoji === em ? 'bg-brand-100 ring-2 ring-brand-500' : 'bg-slate-50 hover:bg-slate-100')}>
                  {em}
                </button>
              ))}
            </div>
          </Field>
          <Field label={t('form.image')} hint={t('form.imageHint')}>
            <div className="flex items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:ring-brand-300">
                <ImagePlus className="size-4" /> {t('form.upload')}
                <input type="file" accept="image/*" className="hidden" onChange={(e) => onBanner(e.target.files?.[0])} />
              </label>
              {form.bannerUrl && (
                <Button type="button" variant="ghost" size="sm" icon={X} onClick={() => set('bannerUrl', '')}>{t('common.remove')}</Button>
              )}
            </div>
          </Field>
        </Section>

        <Section icon={Accessibility} title={t('form.extras')} delay={0.18}>
          <Field label={t('form.accessibility')} hint={t('form.accessibilityHint')}>
            <Textarea rows={2} value={form.accessibility} onChange={(e) => set('accessibility', e.target.value)} placeholder={t('form.accessibilityPh')} />
          </Field>

          <div className="rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 p-4 ring-1 ring-amber-200">
            <Toggle checked={form.hasGuide} onChange={(v) => set('hasGuide', v)} label={<span className="flex items-center gap-1.5"><BookOpen className="size-4" /> {t('form.guide')}</span>} description={t('form.guideHint')} />
            {form.hasGuide && (
              <div className="mt-4 space-y-3">
                <Field label={t('form.festival')}>
                  <Select value={form.festivalId} onChange={(e) => pickFestival(e.target.value)}>
                    <option value="">{t('form.festivalNone')}</option>
                    {FESTIVALS.map((f) => (
                      <option key={f.id} value={f.id}>{f.emoji} {tr(f.name)}</option>
                    ))}
                  </Select>
                </Field>
                {['about', 'wear', 'customs', 'food'].map((k) => (
                  <Field key={k} label={t(`guide.${k}`)}>
                    <Textarea rows={2} value={form.guide[k]} onChange={(e) => set('guide', { ...form.guide, [k]: e.target.value })} />
                  </Field>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-teal-50 to-emerald-50 p-4 ring-1 ring-teal-200">
            <Toggle checked={form.volunteersNeeded} onChange={(v) => set('volunteersNeeded', v)} label={<span className="flex items-center gap-1.5"><HeartHandshake className="size-4" /> {t('form.volunteers')}</span>} description={t('form.volunteersHint')} />
            {form.volunteersNeeded && (
              <Field label={t('form.volunteerRoles')} className="mt-3" hint={t('form.volunteerRolesHint')}>
                <Input value={form.volunteerRoles.join(', ')} onChange={(e) => set('volunteerRoles', e.target.value.split(',').map((s) => s.trimStart()))} placeholder="Welcome desk, Serving food" />
              </Field>
            )}
          </div>
        </Section>

        {error && <Alert color="red" icon={AlertTriangle}>{error}</Alert>}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/85 backdrop-blur-xl lg:left-64">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <p className="hidden text-sm text-slate-500 sm:block">{t('form.footerHint')}</p>
          <div className="flex flex-1 justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => navigate(-1)}>{t('common.cancel')}</Button>
            <Button type="submit" icon={Save} loading={busy}>{original ? t('common.save') : t('form.publish')}</Button>
          </div>
        </div>
      </div>
    </form>
  )
}
