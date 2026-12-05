import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  Languages,
  Handshake,
  Ticket,
  QrCode,
  Shuffle,
  Trophy,
  CalendarHeart,
  MessagesSquare,
  BarChart3,
  ShieldCheck,
  Award,
  WifiOff,
  Sparkles,
  Building2,
  UserPlus,
  CalendarPlus,
  PartyPopper,
  Check,
  Users,
} from 'lucide-react'
import { Button, Card } from '../components/ui'
import { useI18n } from '../i18n'
import { PLANS, PLAN_ORDER, fmtLimit } from '../lib/plans'
import { fmtNumber, cn } from '../lib/utils'

const GREETINGS = [
  { text: 'Welcome', lang: 'en' },
  { text: 'ආයුබෝවන්', lang: 'si' },
  { text: 'வணக்கம்', lang: 'ta' },
]

const FEATURES = [
  { key: 'joint', icon: Handshake, color: 'from-violet-500 to-fuchsia-500' },
  { key: 'translate', icon: Languages, color: 'from-sky-500 to-indigo-500' },
  { key: 'register', icon: Ticket, color: 'from-orange-400 to-pink-500' },
  { key: 'teams', icon: Shuffle, color: 'from-teal-400 to-emerald-500' },
  { key: 'challenges', icon: Trophy, color: 'from-amber-400 to-orange-500' },
  { key: 'checkin', icon: QrCode, color: 'from-fuchsia-500 to-rose-500' },
  { key: 'calendar', icon: CalendarHeart, color: 'from-rose-400 to-red-500' },
  { key: 'results', icon: Award, color: 'from-yellow-400 to-amber-500' },
  { key: 'reports', icon: BarChart3, color: 'from-indigo-500 to-violet-600' },
]

const STEPS = [
  { key: 'one', icon: Building2 },
  { key: 'two', icon: UserPlus },
  { key: 'three', icon: CalendarPlus },
  { key: 'four', icon: PartyPopper },
]

// A small looping demo of the translated chat: one message, shown to readers in three languages
const CHAT = [
  { from: 'Nimal', flag: 'si', original: 'අපි හෙට උදේ 8ට පිටියේ හමුවෙමු!', shown: { en: "Let's meet at the ground at 8 tomorrow morning!", ta: 'நாளை காலை 8 மணிக்கு மைதானத்தில் சந்திப்போம்!' } },
  { from: 'Tharshan', flag: 'ta', original: 'சரி! நான் கொடிகளைக் கொண்டு வருகிறேன்.', shown: { en: 'Okay! I will bring the flags.', si: 'හරි! මම කොඩි ගෙනෙන්නම්.' } },
]

function useCycle(length, ms) {
  const [i, setI] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setI((n) => (n + 1) % length), ms)
    return () => clearInterval(id)
  }, [length, ms])
  return i
}

function Hero() {
  const { t } = useI18n()
  const g = useCycle(GREETINGS.length, 2200)
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute -left-24 top-10 size-80 animate-float rounded-full bg-fuchsia-300/40 blur-3xl" />
      <div className="pointer-events-none absolute right-0 top-0 size-96 animate-float-slow rounded-full bg-sky-300/40 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 size-72 animate-float rounded-full bg-amber-200/50 blur-3xl" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-20 pt-12 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:px-8 lg:pt-20">
        <div>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-sm font-semibold text-brand-700 shadow-sm ring-1 ring-brand-100 backdrop-blur">
            <Sparkles className="size-4" /> {t('landing.badge')}
          </motion.div>
          <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
            {/* Rotating greeting. Sinhala and Tamil letters reach much higher and lower than
                English ones, so every greeting also sits invisibly in the same grid cell: the
                box is always as tall as the tallest greeting, nothing gets cut off, and the
                baseline (and the title below it) stays put while the words change. */}
            <span className="relative grid items-baseline overflow-hidden">
              {GREETINGS.map((x) => (
                <span key={x.lang} lang={x.lang} aria-hidden="true" className="invisible col-start-1 row-start-1">
                  {x.text}
                </span>
              ))}
              <AnimatePresence mode="wait">
                <motion.span
                  key={g}
                  lang={GREETINGS[g].lang}
                  initial={{ y: '100%', opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: '-100%', opacity: 0 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                  className="text-gradient col-start-1 row-start-1 justify-self-start"
                >
                  {GREETINGS[g].text}
                </motion.span>
              </AnimatePresence>
            </span>
            {t('landing.title')}
          </h1>
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mt-5 max-w-xl text-lg text-slate-600">
            {t('landing.subtitle')}
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" to="/signup" iconRight={ArrowRight}>{t('landing.cta')}</Button>
            <Button size="lg" variant="secondary" to="/login">{t('landing.ctaDemo')}</Button>
          </motion.div>
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-slate-500">
            {['landing.point1', 'landing.point2', 'landing.point3'].map((k) => (
              <span key={k} className="flex items-center gap-1.5"><Check className="size-4 text-emerald-500" /> {t(k)}</span>
            ))}
          </div>
        </div>

        <HeroPreview />
      </div>
    </section>
  )
}

function HeroPreview() {
  const { t, lang } = useI18n()
  const reader = useCycle(3, 2600)
  const readerLang = ['en', 'si', 'ta'][reader]
  return (
    <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.6 }} className="relative mx-auto w-full max-w-md">
      <div className="absolute -inset-4 -z-10 rotate-3 rounded-[2rem] bg-gradient-to-br from-brand-500 via-fuchsia-500 to-orange-400 opacity-20 blur-xl" />
      <Card className="overflow-hidden">
        <div className="relative h-32 bg-gradient-to-br from-orange-400 via-pink-500 to-fuchsia-600">
          <div className="absolute -right-6 -top-6 size-28 animate-float rounded-full bg-white/20" />
          <span className="absolute bottom-3 left-4 text-4xl drop-shadow">🏃</span>
          <span className="absolute right-4 top-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold text-pink-600">{t('landing.preview.joint')}</span>
        </div>
        <div className="p-5">
          <p className="font-extrabold text-slate-900">Inter-School Friendship Sports Meet</p>
          <p className="mt-0.5 text-sm text-slate-500">Lighthouse Vidyalaya × Palmyrah Grove College</p>
          <div className="mt-4 flex items-center justify-between rounded-2xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-500">
            <span>{t('landing.preview.reading')}</span>
            <span className="flex gap-1">
              {['EN', 'සිං', 'தமி'].map((l, i) => (
                <span key={l} className={cn('rounded-lg px-2 py-0.5 transition', i === reader ? 'bg-brand-600 text-white' : 'bg-white text-slate-500 ring-1 ring-slate-200')}>{l}</span>
              ))}
            </span>
          </div>
          <div className="mt-3 space-y-2.5">
            {CHAT.map((m, i) => {
              const text = m.flag === readerLang ? m.original : m.shown[readerLang]
              return (
                <motion.div key={i} initial={{ opacity: 0, x: i ? 20 : -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + i * 0.3 }} className={cn('flex', i % 2 && 'justify-end')}>
                  <div className={cn('max-w-[85%] rounded-2xl px-3.5 py-2 text-sm', i % 2 ? 'rounded-br-md bg-gradient-to-r from-brand-600 to-fuchsia-500 text-white' : 'rounded-bl-md bg-slate-100 text-slate-800')}>
                    <p className={cn('mb-0.5 text-[11px] font-bold', i % 2 ? 'text-white/80' : 'text-slate-500')}>{m.from}</p>
                    <AnimatePresence mode="wait">
                      <motion.p key={readerLang} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} lang={readerLang}>
                        {text}
                      </motion.p>
                    </AnimatePresence>
                    {m.flag !== readerLang && <p className={cn('mt-1 flex items-center gap-1 text-[10px]', i % 2 ? 'text-white/70' : 'text-slate-400')}><Languages className="size-3" /> {t('landing.preview.translated')}</p>}
                  </div>
                </motion.div>
              )
            })}
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            {[
              { n: 120, l: t('landing.preview.registered') },
              { n: 8, l: t('landing.preview.teams') },
              { n: 3, l: t('landing.preview.langs') },
            ].map((s) => (
              <div key={s.l} className="rounded-2xl bg-gradient-to-br from-brand-50 to-fuchsia-50 py-2">
                <p className="text-lg font-extrabold text-brand-700">{fmtNumber(s.n, lang)}</p>
                <p className="text-[11px] font-semibold text-slate-500">{s.l}</p>
              </div>
            ))}
          </div>
        </div>
      </Card>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 }} className="absolute -bottom-5 -left-4 flex animate-float-slow items-center gap-2 rounded-2xl bg-white px-3 py-2 shadow-xl ring-1 ring-slate-100 sm:-left-10">
        <span className="flex size-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600"><QrCode className="size-4" /></span>
        <span className="text-xs font-bold text-slate-700">{t('landing.preview.checkedIn')}</span>
      </motion.div>
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2 }} className="absolute -right-3 top-24 flex animate-float items-center gap-2 rounded-2xl bg-white px-3 py-2 shadow-xl ring-1 ring-slate-100 sm:-right-8">
        <span className="flex size-8 items-center justify-center rounded-xl bg-amber-100 text-amber-600"><Users className="size-4" /></span>
        <span className="text-xs font-bold text-slate-700">{t('landing.preview.mixed')}</span>
      </motion.div>
    </motion.div>
  )
}

function SectionTitle({ eyebrow, title, subtitle }) {
  return (
    <div className="mx-auto mb-12 max-w-2xl text-center">
      <p className="text-sm font-bold uppercase tracking-wider text-brand-600">{eyebrow}</p>
      <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">{title}</h2>
      {subtitle && <p className="mt-3 text-slate-600">{subtitle}</p>}
    </div>
  )
}

const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
}

function Features() {
  const { t } = useI18n()
  return (
    <section id="features" className="scroll-mt-20 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionTitle eyebrow={t('landing.nav.features')} title={t('landing.features.title')} subtitle={t('landing.features.subtitle')} />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <motion.div key={f.key} {...reveal} transition={{ delay: (i % 3) * 0.08, duration: 0.45 }}>
              <Card hover className="group h-full p-6">
                <div className={`mb-4 flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br ${f.color} text-white shadow-lg transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110`}>
                  <f.icon className="size-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900">{t(`landing.f.${f.key}.title`)}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{t(`landing.f.${f.key}.text`)}</p>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

function Cohesion() {
  const { t } = useI18n()
  const items = [
    { icon: MessagesSquare, k: 'chat' },
    { icon: Shuffle, k: 'teams' },
    { icon: ShieldCheck, k: 'safe' },
    { icon: WifiOff, k: 'lowData' },
  ]
  return (
    <section className="relative isolate overflow-hidden py-20">
      <div className="absolute inset-0 -z-10 animate-gradient bg-gradient-to-br from-brand-700 via-fuchsia-600 to-orange-500 bg-[length:200%_200%]" />
      <div className="absolute -left-20 top-10 -z-10 size-72 rounded-full bg-white/10 blur-2xl" />
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        <motion.div {...reveal} transition={{ duration: 0.5 }}>
          <p className="text-sm font-bold uppercase tracking-wider text-white/80">{t('landing.cohesion.eyebrow')}</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{t('landing.cohesion.title')}</h2>
          <p className="mt-4 text-lg text-white/85">{t('landing.cohesion.text')}</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {items.map(({ icon: Icon, k }) => (
              <div key={k} className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur">
                <Icon className="mb-2 size-5 text-amber-200" />
                <p className="font-bold text-white">{t(`landing.cohesion.${k}`)}</p>
                <p className="mt-0.5 text-sm text-white/75">{t(`landing.cohesion.${k}Text`)}</p>
              </div>
            ))}
          </div>
        </motion.div>
        <motion.div {...reveal} transition={{ duration: 0.5, delay: 0.1 }} className="grid grid-cols-2 gap-4">
          {[
            { team: 'Peacock', emoji: '🦚', color: 'from-sky-400 to-indigo-500', mix: [45, 35, 20] },
            { team: 'Lotus', emoji: '🪷', color: 'from-pink-400 to-rose-500', mix: [35, 40, 25] },
            { team: 'Elephant', emoji: '🐘', color: 'from-amber-400 to-orange-500', mix: [40, 30, 30] },
            { team: 'Palmyrah', emoji: '🌴', color: 'from-emerald-400 to-teal-500', mix: [30, 45, 25] },
          ].map((tm, i) => (
            <motion.div key={tm.team} animate={{ y: [0, i % 2 ? 8 : -8, 0] }} transition={{ duration: 5 + i, repeat: Infinity, ease: 'easeInOut' }} className="rounded-3xl bg-white p-5 shadow-2xl">
              <div className={`mb-3 flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br ${tm.color} text-2xl`}>{tm.emoji}</div>
              <p className="font-extrabold text-slate-900">{tm.team}</p>
              <p className="mb-3 text-xs text-slate-500">{t('landing.cohesion.mixLabel')}</p>
              <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
                <span className="rounded-l-full bg-brand-500" style={{ width: `${tm.mix[0]}%` }} />
                <span className="bg-orange-400" style={{ width: `${tm.mix[1]}%` }} />
                <span className="rounded-r-full bg-teal-400" style={{ width: `${tm.mix[2]}%` }} />
              </div>
              <div className="mt-2 flex justify-between text-[10px] font-semibold text-slate-500">
                <span>EN</span><span>සිං</span><span>தமி</span>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

function HowItWorks() {
  const { t } = useI18n()
  return (
    <section id="how" className="scroll-mt-20 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionTitle eyebrow={t('landing.nav.how')} title={t('landing.how.title')} subtitle={t('landing.how.subtitle')} />
        <div className="relative grid gap-6 md:grid-cols-4">
          <div className="absolute left-[12%] right-[12%] top-8 hidden h-0.5 bg-gradient-to-r from-brand-300 via-fuchsia-300 to-orange-300 md:block" />
          {STEPS.map((s, i) => (
            <motion.div key={s.key} {...reveal} transition={{ delay: i * 0.1, duration: 0.45 }} className="relative text-center">
              <div className="relative mx-auto mb-4 flex size-16 items-center justify-center rounded-3xl bg-white text-brand-600 shadow-lg ring-1 ring-slate-100">
                <s.icon className="size-7" />
                <span className="absolute -right-2 -top-2 flex size-7 items-center justify-center rounded-full bg-gradient-to-br from-brand-600 to-fuchsia-500 text-xs font-bold text-white">{i + 1}</span>
              </div>
              <h3 className="font-bold text-slate-900">{t(`landing.how.${s.key}`)}</h3>
              <p className="mt-1 text-sm text-slate-600">{t(`landing.how.${s.key}Text`)}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

function Pricing() {
  const { t, lang } = useI18n()
  return (
    <section id="pricing" className="scroll-mt-20 bg-white/60 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionTitle eyebrow={t('landing.nav.pricing')} title={t('landing.pricing.title')} subtitle={t('landing.pricing.subtitle')} />
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
          {PLAN_ORDER.map((id, i) => {
            const p = PLANS[id]
            return (
              <motion.div key={id} {...reveal} transition={{ delay: i * 0.08, duration: 0.45 }}>
                <Card hover className={cn('relative flex h-full flex-col overflow-hidden p-6', p.popular && 'ring-2 ring-brand-500')}>
                  <div className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${p.color}`} />
                  {p.popular && <span className="absolute right-4 top-4 rounded-full bg-brand-600 px-2.5 py-0.5 text-xs font-bold text-white">{t('landing.pricing.popular')}</span>}
                  <p className="text-lg font-extrabold text-slate-900">{t(`plan.${id}`)}</p>
                  <p className="mt-0.5 text-sm text-slate-500">{t(`landing.pricing.${id}`)}</p>
                  <p className="mt-4 text-3xl font-extrabold text-slate-900">
                    {p.price === null ? t('plan.onRequest') : p.price === 0 ? t('plan.freePrice') : `LKR ${fmtNumber(p.price, lang)}`}
                    {p.price > 0 && <span className="text-sm font-semibold text-slate-500"> / {t('plan.month')}</span>}
                  </p>
                  <ul className="mt-5 flex-1 space-y-2 text-sm text-slate-600">
                    {[
                      t('plan.f.members', { n: fmtLimit(p.members) }),
                      t('plan.f.events', { n: fmtLimit(p.activeEvents) }),
                      t('plan.f.translations', { n: fmtLimit(p.translations) }),
                      t('plan.f.cohesion'),
                      ...(p.reports ? [t('plan.f.reports')] : []),
                    ].map((line) => (
                      <li key={line} className="flex items-start gap-2"><Check className="mt-0.5 size-4 shrink-0 text-emerald-500" /> {line}</li>
                    ))}
                  </ul>
                  <Button className="mt-6" variant={p.popular ? 'primary' : 'secondary'} to="/signup">{t('landing.pricing.start')}</Button>
                </Card>
              </motion.div>
            )
          })}
        </div>
        <p className="mt-6 text-center text-sm text-slate-500">{t('landing.pricing.note')}</p>
      </div>
    </section>
  )
}

function FinalCta() {
  const { t } = useI18n()
  return (
    <section className="py-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <motion.div {...reveal} transition={{ duration: 0.5 }} className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-brand-600 via-fuchsia-500 to-orange-400 p-10 text-center shadow-2xl sm:p-14">
          <div className="absolute -right-12 -top-12 size-48 animate-float rounded-full bg-white/15" />
          <div className="absolute -bottom-16 left-10 size-40 animate-float-slow rounded-full bg-white/10" />
          <h2 className="relative text-3xl font-extrabold text-white sm:text-4xl">{t('landing.final.title')}</h2>
          <p className="relative mx-auto mt-3 max-w-xl text-white/90">{t('landing.final.text')}</p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <Button size="lg" variant="secondary" to="/signup" iconRight={ArrowRight}>{t('landing.cta')}</Button>
            <Button size="lg" className="bg-white/15 text-white ring-1 ring-white/40 hover:bg-white/25" variant="ghost" to="/calendar">{t('landing.final.calendar')}</Button>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

export default function Landing() {
  const { hash } = useLocation()
  // Scroll to #features / #how / #pricing after the page has rendered
  useEffect(() => {
    if (!hash) return
    const id = setTimeout(() => document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' }), 60)
    return () => clearTimeout(id)
  }, [hash])

  return (
    <>
      <Hero />
      <Features />
      <Cohesion />
      <HowItWorks />
      <Pricing />
      <FinalCta />
    </>
  )
}
