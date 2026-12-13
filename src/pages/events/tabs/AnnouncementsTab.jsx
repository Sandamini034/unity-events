import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Megaphone, Pin, PinOff, Trash2, Languages, Send, Wand2, Eye, EyeOff, AlertTriangle } from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import { useI18n } from '../../../i18n'
import { useToast } from '../../../components/ui/Toast'
import { useCollection } from '../../../hooks/useData'
import { db } from '../../../lib/db'
import { Card, Button, Textarea, Toggle, EmptyState, Avatar, Badge, Field } from '../../../components/ui'
import { postAnnouncement } from '../../../lib/api'
import { translateAll, detectLanguage } from '../../../lib/translate'
import { LANGS, LANG_LABELS } from '../../../lib/config'
import { timeAgo, cn } from '../../../lib/utils'

function Composer({ event }) {
  const { user } = useAuth()
  const { t } = useI18n()
  const toast = useToast()
  const [text, setText] = useState('')
  const [preview, setPreview] = useState(null) // {en, si, ta}
  const [pinned, setPinned] = useState(false)
  const [busy, setBusy] = useState('')

  const translate = async () => {
    setBusy('tr')
    const res = await translateAll(text.trim(), detectLanguage(text))
    setPreview({ ...res.translations })
    if (res.failed) toast(t('ann.translateFailed'), 'warning')
    setBusy('')
  }
  const publish = async () => {
    setBusy('pub')
    try {
      await postAnnouncement(user, event, preview, pinned)
      setText('')
      setPreview(null)
      setPinned(false)
      toast(t('ann.published'))
    } catch {
      toast(t('err.generic'), 'error')
    }
    setBusy('')
  }

  return (
    <Card className="p-5">
      <p className="mb-3 flex items-center gap-2 font-bold text-slate-900">
        <Megaphone className="size-5 text-brand-600" /> {t('ann.new')}
      </p>
      <Textarea rows={3} value={text} onChange={(e) => { setText(e.target.value); setPreview(null) }} placeholder={t('ann.placeholder')} />
      <AnimatePresence>
        {preview && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="mt-4 rounded-2xl bg-brand-50/60 p-4 ring-1 ring-brand-100">
              <p className="mb-3 flex items-center gap-1.5 text-sm font-bold text-brand-800">
                <Languages className="size-4" /> {t('ann.checkTranslations')}
              </p>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {LANGS.map((l) => (
                  <Field key={l} label={LANG_LABELS[l]}>
                    <Textarea lang={l} rows={4} value={preview[l] || ''} onChange={(e) => setPreview((p) => ({ ...p, [l]: e.target.value }))} placeholder={t('ann.typeManually')} />
                  </Field>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <Toggle checked={pinned} onChange={setPinned} label={t('ann.pin')} />
        <div className="flex gap-2">
          {!preview ? (
            <Button icon={Wand2} disabled={!text.trim()} loading={busy === 'tr'} onClick={translate}>{t('ann.translate')}</Button>
          ) : (
            <Button icon={Send} loading={busy === 'pub'} onClick={publish}>{t('ann.publish')}</Button>
          )}
        </div>
      </div>
    </Card>
  )
}

function Item({ a, coordinator }) {
  const { t, lang } = useI18n()
  const [original, setOriginal] = useState(false)
  const translated = a.originalLanguage !== lang && a.translations?.[lang]
  const text = original || !translated ? a.text : a.translations[lang]
  return (
    <motion.div layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <Card className={cn('p-5', a.pinned && 'ring-2 ring-amber-300')}>
        <div className="flex items-start gap-3">
          <Avatar name={a.authorName} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-bold text-slate-900">{a.authorName}</p>
              <span className="text-xs text-slate-400">{timeAgo(a.createdAt, lang)}</span>
              {a.pinned && <Badge color="amber" icon={Pin}>{t('ann.pinned')}</Badge>}
            </div>
            <p lang={original || !translated ? a.originalLanguage : lang} className="mt-2 whitespace-pre-line leading-relaxed text-slate-700">{text}</p>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
              {translated && (
                <button onClick={() => setOriginal((o) => !o)} className="flex items-center gap-1 font-semibold text-brand-600 hover:text-brand-800">
                  {original ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                  {original ? t('chat.showTranslation') : t('chat.showOriginal', { lang: LANG_LABELS[a.originalLanguage] })}
                </button>
              )}
              {a.originalLanguage !== lang && !a.translations?.[lang] && (
                <span className="flex items-center gap-1 text-amber-600"><AlertTriangle className="size-3.5" /> {t('chat.noTranslation')}</span>
              )}
            </div>
          </div>
          {coordinator && (
            <div className="flex shrink-0 gap-1">
              <button onClick={() => db.update('announcements', a.id, { pinned: !a.pinned })} className="rounded-lg p-2 text-slate-400 hover:bg-amber-50 hover:text-amber-600" aria-label={a.pinned ? t('ann.unpin') : t('ann.pin')}>
                {a.pinned ? <PinOff className="size-4" /> : <Pin className="size-4" />}
              </button>
              <button onClick={() => db.remove('announcements', a.id)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label={t('common.delete')}>
                <Trash2 className="size-4" />
              </button>
            </div>
          )}
        </div>
      </Card>
    </motion.div>
  )
}

export default function AnnouncementsTab({ event, coordinator }) {
  const { t } = useI18n()
  const { data } = useCollection('announcements', [['eventId', '==', event.id]], {
    sort: (a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.createdAt - a.createdAt,
  })
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {coordinator && <Composer event={event} />}
      {data.length === 0 ? (
        <Card>
          <EmptyState icon={Megaphone} title={t('ann.none')} description={t('ann.noneText')} />
        </Card>
      ) : (
        data.map((a) => <Item key={a.id} a={a} coordinator={coordinator} />)
      )}
    </div>
  )
}
