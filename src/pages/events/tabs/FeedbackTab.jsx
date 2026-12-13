import { useState } from 'react'
import { motion } from 'framer-motion'
import { MessageSquareHeart, Lock, Send, Smile, ThumbsUp, ThumbsDown, Users2, Repeat2, Star } from 'lucide-react'
import { useI18n } from '../../../i18n'
import { useToast } from '../../../components/ui/Toast'
import { useCollection } from '../../../hooks/useData'
import { Card, CardHeader, Button, Textarea, StatCard, EmptyState } from '../../../components/ui'
import { submitFeedback } from '../../../lib/api'
import { celebrate } from '../../../lib/celebrate'
import { cn } from '../../../lib/utils'

function YesNo({ value, onChange }) {
  const { t } = useI18n()
  return (
    <div className="flex gap-2">
      {[
        { v: true, label: t('common.yes'), icon: ThumbsUp, cls: 'from-emerald-400 to-teal-500' },
        { v: false, label: t('common.no'), icon: ThumbsDown, cls: 'from-slate-400 to-slate-500' },
      ].map((o) => (
        <button
          key={String(o.v)}
          type="button"
          onClick={() => onChange(o.v)}
          className={cn('flex flex-1 items-center justify-center gap-2 rounded-2xl px-4 py-3 font-semibold transition', value === o.v ? `bg-gradient-to-r ${o.cls} text-white shadow-md` : 'bg-slate-100 text-slate-600 hover:bg-slate-200')}
        >
          <o.icon className="size-4" /> {o.label}
        </button>
      ))}
    </div>
  )
}

function Survey({ reg }) {
  const { t } = useI18n()
  const toast = useToast()
  const [a, setA] = useState({ met: null, ease: 0, again: null, comment: '' })
  const [busy, setBusy] = useState(false)
  const ready = a.met !== null && a.ease > 0 && a.again !== null
  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    await submitFeedback(reg, { met: a.met, ease: a.ease, again: a.again, comment: a.comment.trim() })
    celebrate()
    toast(t('fb.thanks'))
    setBusy(false)
  }
  return (
    <Card className="mx-auto max-w-2xl overflow-hidden">
      <div className="bg-gradient-to-r from-brand-600 via-fuchsia-500 to-orange-400 p-6 text-white">
        <MessageSquareHeart className="mb-2 size-8" />
        <p className="text-xl font-extrabold">{t('fb.title')}</p>
        <p className="flex items-center gap-1.5 text-sm text-white/90"><Lock className="size-3.5" /> {t('fb.anonymous')}</p>
      </div>
      <form onSubmit={submit} className="space-y-6 p-6">
        <div>
          <p className="mb-2 font-semibold text-slate-800">1. {t('fb.q.met')}</p>
          <YesNo value={a.met} onChange={(v) => setA({ ...a, met: v })} />
        </div>
        <div>
          <p className="mb-2 font-semibold text-slate-800">2. {t('fb.q.ease')}</p>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <motion.button
                whileTap={{ scale: 0.85 }}
                type="button"
                key={n}
                onClick={() => setA({ ...a, ease: n })}
                className={cn('flex flex-1 flex-col items-center gap-1 rounded-2xl py-3 transition', a.ease >= n ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-400 hover:bg-slate-200')}
                aria-label={`${n}`}
              >
                <Star className={cn('size-6', a.ease >= n && 'fill-amber-400')} />
                <span className="text-xs font-bold">{n}</span>
              </motion.button>
            ))}
          </div>
          <div className="mt-1 flex justify-between text-xs text-slate-400"><span>{t('fb.hard')}</span><span>{t('fb.easy')}</span></div>
        </div>
        <div>
          <p className="mb-2 font-semibold text-slate-800">3. {t('fb.q.again')}</p>
          <YesNo value={a.again} onChange={(v) => setA({ ...a, again: v })} />
        </div>
        <div>
          <p className="mb-2 font-semibold text-slate-800">4. {t('fb.q.comment')} <span className="font-normal text-slate-400">({t('common.optional')})</span></p>
          <Textarea rows={3} value={a.comment} onChange={(e) => setA({ ...a, comment: e.target.value })} />
        </div>
        <Button type="submit" size="lg" className="w-full" icon={Send} disabled={!ready} loading={busy}>{t('fb.submit')}</Button>
      </form>
    </Card>
  )
}

export function feedbackSummary(list) {
  const n = list.length
  if (!n) return { n: 0, met: 0, again: 0, ease: 0 }
  return {
    n,
    met: Math.round((list.filter((f) => f.answers?.met).length / n) * 100),
    again: Math.round((list.filter((f) => f.answers?.again).length / n) * 100),
    ease: list.reduce((s, f) => s + (f.answers?.ease || 0), 0) / n,
  }
}

export default function FeedbackTab({ event, coordinator, myReg }) {
  const { t } = useI18n()
  const { data } = useCollection('feedback', [['eventId', '==', event.id]], { enabled: coordinator })
  if (!coordinator) {
    if (myReg?.feedbackGiven)
      return (
        <Card className="mx-auto max-w-lg">
          <EmptyState icon={Smile} title={t('fb.done')} description={t('fb.doneText')} />
        </Card>
      )
    return <Survey reg={myReg} />
  }
  const s = feedbackSummary(data)
  const comments = data.map((f) => f.answers?.comment).filter(Boolean)
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={MessageSquareHeart} label={t('fb.responses')} value={s.n} />
        <StatCard icon={Users2} label={t('fb.metSomeone')} value={s.met} suffix="%" color="from-teal-400 to-emerald-500" delay={0.05} hint={t('fb.target70')} />
        <StatCard icon={Smile} label={t('fb.easeAvg')} value={Math.round(s.ease * 10) / 10} suffix="/5" color="from-amber-400 to-orange-500" delay={0.1} />
        <StatCard icon={Repeat2} label={t('fb.wouldAgain')} value={s.again} suffix="%" color="from-sky-500 to-indigo-500" delay={0.15} hint={t('fb.target70')} />
      </div>
      <Card>
        <CardHeader title={t('fb.comments')} subtitle={t('fb.anonymous')} icon={Lock} />
        {comments.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-500">{t('fb.noComments')}</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {comments.map((c, i) => (
              <li key={i} className="px-5 py-3 text-sm text-slate-700">“{c}”</li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
