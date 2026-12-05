import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { CalendarHeart, ChevronLeft, ChevronRight, Shirt, Sparkles, Utensils, Info, HeartHandshake } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../i18n'
import { useVisibleEvents } from '../hooks/useEvents'
import { PageHeader, Card, CardHeader, Modal, Badge, Button } from '../components/ui'
import { FESTIVALS, festivalById } from '../lib/festivals'
import { EVENT_TYPES } from '../lib/constants'
import { LANG_LOCALES } from '../lib/config'
import { cn, fmtDate } from '../lib/utils'

const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

function FestivalGuide({ f }) {
  const { t, tr, lang } = useI18n()
  return (
    <div>
      <div className={`-mx-6 -mt-5 mb-5 bg-gradient-to-br ${f.color} px-6 py-6 text-white`}>
        <span className="text-5xl">{f.emoji}</span>
        <p className="mt-2 text-2xl font-extrabold">{tr(f.name)}</p>
        <p className="text-sm text-white/90">{fmtDate(new Date(f.date).getTime(), lang, { weekday: 'long', month: 'long' })}</p>
      </div>
      <p className="mb-5 leading-relaxed text-slate-700">{tr(f.about)}</p>
      <div className="space-y-3">
        {[
          { k: 'wear', icon: Shirt, color: 'from-sky-400 to-indigo-500' },
          { k: 'customs', icon: Sparkles, color: 'from-fuchsia-400 to-pink-500' },
          { k: 'food', icon: Utensils, color: 'from-emerald-400 to-teal-500' },
        ].map(({ k, icon: Icon, color }) => (
          <div key={k} className="flex gap-3 rounded-2xl bg-slate-50 p-3">
            <div className={`flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${color} text-white`}><Icon className="size-4" /></div>
            <div>
              <p className="text-sm font-bold text-slate-800">{t(`guide.${k}`)}</p>
              <p className="text-sm text-slate-600">{tr(f[k])}</p>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-4 flex items-start gap-1.5 text-xs text-slate-500"><Info className="mt-0.5 size-3.5 shrink-0" /> {t('cal.dateNote')}</p>
    </div>
  )
}

export default function CalendarPage() {
  const { user } = useAuth()
  const { t, tr, lang } = useI18n()
  const [params, setParams] = useSearchParams()
  const { data: events } = useVisibleEvents(user)
  const [cursor, setCursor] = useState(() => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })
  const [selected, setSelected] = useState(new Date())
  const festival = festivalById[params.get('festival')]

  const weekdays = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(LANG_LOCALES[lang], { weekday: 'short' })
    return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(2024, 0, 7 + i)))
  }, [lang])

  const days = useMemo(() => {
    const start = new Date(cursor)
    start.setDate(1 - start.getDay())
    return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i))
  }, [cursor])

  const itemsOn = (d) => ({
    fests: FESTIVALS.filter((f) => sameDay(new Date(f.date), d)),
    evs: events.filter((e) => sameDay(new Date(e.startAt), d) && e.status !== 'cancelled'),
  })
  const sel = itemsOn(selected)
  const upcomingFests = FESTIVALS.filter((f) => new Date(f.date).getTime() > Date.now() - 86400000)
  const volunteerEvents = events.filter((e) => e.volunteersNeeded && e.startAt > Date.now())

  return (
    <div>
      <PageHeader icon={CalendarHeart} title={t('cal.title')} subtitle={t('cal.subtitle')} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_360px]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <button onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100" aria-label={t('cal.prev')}>
              <ChevronLeft className="size-5" />
            </button>
            <AnimatePresence mode="wait">
              <motion.p key={cursor.toISOString()} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} className="text-lg font-extrabold text-slate-900">
                {new Intl.DateTimeFormat(LANG_LOCALES[lang], { month: 'long', year: 'numeric' }).format(cursor)}
              </motion.p>
            </AnimatePresence>
            <button onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100" aria-label={t('cal.next')}>
              <ChevronRight className="size-5" />
            </button>
          </div>
          <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50/60 text-center text-xs font-bold uppercase tracking-wide text-slate-400">
            {weekdays.map((w) => (
              <div key={w} className="py-2">{w}</div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {days.map((d, i) => {
              const { fests, evs } = itemsOn(d)
              const inMonth = d.getMonth() === cursor.getMonth()
              const today = sameDay(d, new Date())
              const isSel = sameDay(d, selected)
              return (
                <button
                  key={i}
                  onClick={() => setSelected(d)}
                  className={cn(
                    'relative min-h-[76px] border-b border-r border-slate-100 p-1.5 text-left transition sm:min-h-[96px]',
                    !inMonth && 'bg-slate-50/50 text-slate-300',
                    isSel ? 'bg-brand-50 ring-2 ring-inset ring-brand-400' : 'hover:bg-slate-50',
                  )}
                >
                  <span className={cn('flex size-7 items-center justify-center rounded-full text-sm font-semibold', today ? 'bg-gradient-to-br from-brand-600 to-fuchsia-500 text-white' : inMonth ? 'text-slate-700' : '')}>{d.getDate()}</span>
                  <div className="mt-1 space-y-0.5">
                    {fests.map((f) => (
                      <span key={f.id} className={`block truncate rounded-md bg-gradient-to-r ${f.color} px-1 text-[10px] font-semibold text-white`}>{f.emoji} <span className="hidden sm:inline">{tr(f.name)}</span></span>
                    ))}
                    {evs.slice(0, 2).map((e) => (
                      <span key={e.id} className={`block truncate rounded-md bg-gradient-to-r ${EVENT_TYPES[e.type]?.color} px-1 text-[10px] font-semibold text-white opacity-90`}>
                        <span className="hidden sm:inline">{e.title}</span>
                        <span className="sm:hidden">•</span>
                      </span>
                    ))}
                  </div>
                </button>
              )
            })}
          </div>
          <div className="flex flex-wrap gap-4 px-5 py-3 text-xs text-slate-500">
            <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-gradient-to-r from-amber-300 to-orange-400" /> {t('cal.legendFestival')}</span>
            <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-gradient-to-r from-brand-500 to-fuchsia-500" /> {t('cal.legendEvent')}</span>
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title={fmtDate(selected.getTime(), lang, { weekday: 'long', month: 'long' })} />
            <div className="space-y-2 p-4">
              {sel.fests.length + sel.evs.length === 0 && <p className="py-4 text-center text-sm text-slate-500">{t('cal.nothing')}</p>}
              {sel.fests.map((f) => (
                <button key={f.id} onClick={() => setParams({ festival: f.id })} className="flex w-full items-center gap-3 rounded-2xl bg-amber-50 p-3 text-left transition hover:bg-amber-100">
                  <span className="text-2xl">{f.emoji}</span>
                  <span className="text-sm font-bold text-slate-800">{tr(f.name)}</span>
                </button>
              ))}
              {sel.evs.map((e) => (
                <Link key={e.id} to={`/events/${e.id}`} className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3 transition hover:bg-brand-50">
                  <span className="text-2xl">{e.bannerEmoji || EVENT_TYPES[e.type]?.emoji}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold text-slate-800">{e.title}</span>
                    <span className="block truncate text-xs text-slate-500">{e.venue}</span>
                  </span>
                </Link>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title={t('cal.festivals')} subtitle={t('cal.festivalsSub')} icon={Sparkles} />
            <div className="scrollbar-thin max-h-96 space-y-1 overflow-y-auto p-2">
              {upcomingFests.map((f, i) => (
                <motion.button key={f.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }} onClick={() => setParams({ festival: f.id })} className="flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition hover:bg-slate-50">
                  <span className={`flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${f.color} text-xl`}>{f.emoji}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-slate-800">{tr(f.name)}</span>
                    <span className="block text-xs text-slate-500">{fmtDate(new Date(f.date).getTime(), lang)}</span>
                  </span>
                  <Badge color="amber">{t('cal.guide')}</Badge>
                </motion.button>
              ))}
            </div>
          </Card>

          {volunteerEvents.length > 0 && (
            <Card>
              <CardHeader title={t('cal.volunteer')} subtitle={t('cal.volunteerSub')} icon={HeartHandshake} />
              <div className="space-y-1 p-2">
                {volunteerEvents.map((e) => (
                  <Link key={e.id} to={`/events/${e.id}`} className="flex items-center gap-3 rounded-2xl p-2.5 transition hover:bg-teal-50">
                    <span className="text-2xl">{e.bannerEmoji}</span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold text-slate-800">{e.title}</span>
                      <span className="block truncate text-xs text-slate-500">{e.volunteerRoles?.join(' · ')}</span>
                    </span>
                  </Link>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
      <Modal open={!!festival} onClose={() => setParams({})} title={t('guide.title')}>
        {festival && <FestivalGuide f={festival} />}
        {festival && !user && (
          <div className="mt-5 text-center">
            <Button to="/signup">{t('auth.getStarted')}</Button>
          </div>
        )}
      </Modal>
    </div>
  )
}
