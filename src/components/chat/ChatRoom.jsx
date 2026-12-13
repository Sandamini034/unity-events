import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Send, Languages, MoreVertical, Flag, VolumeX, Volume2, Trash2, Info, Eye, EyeOff, AlertTriangle, Loader2 } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useI18n } from '../../i18n'
import { useToast } from '../ui/Toast'
import { useCollection } from '../../hooks/useData'
import { Avatar, Modal, Button, Select } from '../ui'
import { sendMessage, removeMessage, reportMessage, toggleMute } from '../../lib/api'
import { isEventCoordinator } from '../../lib/roles'
import { containsBadWords } from '../../lib/moderation'
import { LANG_LABELS } from '../../lib/config'
import { cn, fmtTime, fmtDate } from '../../lib/utils'

const SCRIPT = {
  si: /\p{Script=Sinhala}/u,
  ta: /\p{Script=Tamil}/u,
}

function Bubble({ msg, mine, event, instMap, onReport }) {
  const { user } = useAuth()
  const { t, lang } = useI18n()
  const toast = useToast()
  const [showOriginal, setShowOriginal] = useState(false)
  const [menu, setMenu] = useState(false)
  const coordinator = isEventCoordinator(event, user)
  const muted = user.mutedUserIds?.includes(msg.senderId)
  const candidate = msg.translations?.[lang]
  const valid = !!candidate && (!SCRIPT[lang] || SCRIPT[lang].test(candidate))
  const translated = msg.originalLanguage !== lang && valid
  const text = translated && !showOriginal ? candidate : msg.text
  const inst = instMap?.[msg.senderInstitutionId]

  if (msg.removed)
    return <p className={cn('my-1 text-xs italic text-slate-400', mine ? 'text-right' : '')}>{t('chat.removed')}</p>
  if (muted && !mine)
    return <p className="my-1 text-xs italic text-slate-400">{t('chat.mutedMsg')}</p>

  return (
    <motion.div initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className={cn('group flex gap-2.5', mine && 'flex-row-reverse')}>
      {!mine && <Avatar name={msg.senderName} size="sm" className="mt-5" />}
      <div className={cn('max-w-[80%] sm:max-w-[70%]', mine && 'items-end text-right')}>
        {!mine && (
          <p className="mb-1 flex items-center gap-1.5 px-1 text-xs font-semibold text-slate-600">
            {msg.senderName}
            {inst && <span className="font-normal text-slate-400">· {inst.logo} {inst.name}</span>}
          </p>
        )}
        <div className={cn('relative inline-block text-left')}>
          <div
            lang={showOriginal || !translated ? msg.originalLanguage : lang}
            className={cn(
              'whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed shadow-sm',
              mine ? 'rounded-br-md bg-gradient-to-br from-brand-600 to-fuchsia-500 text-white' : 'rounded-bl-md bg-white text-slate-800 ring-1 ring-slate-200',
            )}
          >
            {text}
          </div>
          <div className={cn('absolute top-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100', mine ? '-left-9' : '-right-9')}>
            <button onClick={() => setMenu((m) => !m)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label={t('chat.options')}>
              <MoreVertical className="size-4" />
            </button>
            <AnimatePresence>
              {menu && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  onMouseLeave={() => setMenu(false)}
                  className={cn('absolute z-20 mt-1 w-44 rounded-xl bg-white p-1 text-sm shadow-xl ring-1 ring-slate-200', mine ? 'left-0' : 'right-0')}
                >
                  {!mine && (
                    <>
                      <button className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-slate-700 hover:bg-slate-50" onClick={() => { setMenu(false); onReport(msg) }}>
                        <Flag className="size-4" /> {t('chat.report')}
                      </button>
                      <button
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-slate-700 hover:bg-slate-50"
                        onClick={async () => {
                          setMenu(false)
                          await toggleMute(user, msg.senderId)
                          toast(muted ? t('chat.unmuted') : t('chat.muted'))
                        }}
                      >
                        {muted ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />} {muted ? t('chat.unmute') : t('chat.mute')}
                      </button>
                    </>
                  )}
                  {(coordinator || mine) && (
                    <button
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-rose-600 hover:bg-rose-50"
                      onClick={async () => {
                        setMenu(false)
                        await removeMessage(user, msg)
                        toast(t('chat.removedToast'))
                      }}
                    >
                      <Trash2 className="size-4" /> {t('chat.remove')}
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        <div className={cn('mt-1 flex flex-wrap items-center gap-2 px-1 text-[11px] text-slate-400', mine && 'justify-end')}>
          <span>{fmtTime(msg.createdAt, lang)}</span>
          {translated && (
            <button onClick={() => setShowOriginal((s) => !s)} className="flex items-center gap-1 font-semibold text-brand-500 hover:text-brand-700">
              {showOriginal ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
              {showOriginal ? t('chat.showTranslation') : t('chat.showOriginal', { lang: LANG_LABELS[msg.originalLanguage] })}
            </button>
          )}
          {translated && !showOriginal && (
            <span className="flex items-center gap-1">
              <Languages className="size-3" /> {t('chat.translatedFrom', { lang: LANG_LABELS[msg.originalLanguage] })}
            </span>
          )}
          {msg.originalLanguage !== lang && !translated && (
            <span className="flex items-center gap-1 text-amber-500">
              <AlertTriangle className="size-3" /> {msg.overLimit ? t('chat.overLimit') : t('chat.noTranslation')}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  )
}

export default function ChatRoom({ chatId, event, title, subtitle, instMap, className, canPost = true }) {
  const { user } = useAuth()
  const { t, lang } = useI18n()
  const toast = useToast()
  const { data } = useCollection('messages', [['chatId', '==', chatId]], { sort: (a, b) => a.createdAt - b.createdAt })
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [reporting, setReporting] = useState(null)
  const [reason, setReason] = useState('')
  const scrollRef = useRef(null)

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [data.length])

  // group messages by day for date separators
  const groups = useMemo(() => {
    const out = []
    let last = ''
    for (const m of data) {
      const day = new Date(m.createdAt).toDateString()
      if (day !== last) {
        out.push({ day: m.createdAt, items: [] })
        last = day
      }
      out[out.length - 1].items.push(m)
    }
    return out
  }, [data])

  const send = async (e) => {
    e?.preventDefault()
    if (!text.trim() || sending) return
    if (containsBadWords(text)) toast(t('chat.filtered'), 'warning')
    setSending(true)
    const value = text
    setText('')
    try {
      const res = await sendMessage(user, chatId, event, value)
      if (res?.overLimit) toast(t('chat.overLimitToast'), 'warning')
    } catch (err) {
      console.error(err)
      setText(value)
      toast(t('err.generic'), 'error')
    } finally {
      setSending(false)
    }
  }

  const reasons = ['chat.reason.unkind', 'chat.reason.hate', 'chat.reason.spam', 'chat.reason.unsafe', 'chat.reason.other']

  return (
    <div className={cn('flex h-[70vh] min-h-[420px] flex-col overflow-hidden rounded-3xl bg-gradient-to-b from-white to-slate-50 ring-1 ring-slate-200', className)}>
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-white/80 px-5 py-3 backdrop-blur">
        <div className="min-w-0">
          <p className="truncate font-bold text-slate-900">{title}</p>
          {subtitle && <p className="truncate text-xs text-slate-500">{subtitle}</p>}
        </div>
        <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
          <Languages className="size-3.5" /> {t('chat.readingIn', { lang: LANG_LABELS[lang] })}
        </span>
      </div>

      <div ref={scrollRef} className="scrollbar-thin flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-6">
        {data.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center text-center text-slate-500">
            <div className="mb-3 flex gap-2 text-lg">
              <span className="rounded-2xl bg-white px-3 py-1.5 shadow-sm ring-1 ring-slate-200" lang="si">ආයුබෝවන්</span>
              <span className="rounded-2xl bg-white px-3 py-1.5 shadow-sm ring-1 ring-slate-200" lang="ta">வணக்கம்</span>
              <span className="rounded-2xl bg-white px-3 py-1.5 shadow-sm ring-1 ring-slate-200">Hello</span>
            </div>
            <p className="text-sm">{t('chat.empty')}</p>
          </div>
        )}
        {groups.map((g) => (
          <div key={g.day} className="space-y-3">
            <div className="flex justify-center">
              <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-500">{fmtDate(g.day, lang, { weekday: 'short' })}</span>
            </div>
            {g.items.map((m) => (
              <Bubble key={m.id} msg={m} mine={m.senderId === user.id} event={event} instMap={instMap} onReport={setReporting} />
            ))}
          </div>
        ))}
      </div>

      <div className="border-t border-slate-100 bg-white px-3 pb-3 pt-2 sm:px-4">
        <p className="mb-2 flex items-center gap-1.5 px-1 text-[11px] text-slate-400">
          <Info className="size-3" /> {t('chat.disclaimer')}
        </p>
        {canPost && user.approved ? (
          <form onSubmit={send} className="flex items-end gap-2">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) send(e)
              }}
              rows={1}
              maxLength={1000}
              placeholder={t('chat.placeholder')}
              aria-label={t('chat.placeholder')}
              className="input max-h-32 min-h-[46px] flex-1 resize-none rounded-2xl"
            />
            <motion.button
              whileTap={{ scale: 0.9 }}
              type="submit"
              disabled={!text.trim() || sending}
              className="flex size-[46px] shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-fuchsia-500 text-white shadow-glow transition disabled:opacity-40"
              aria-label={t('chat.send')}
            >
              {sending ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5" />}
            </motion.button>
          </form>
        ) : (
          <p className="rounded-xl bg-slate-50 px-3 py-2.5 text-center text-sm text-slate-500">{user.approved ? t('chat.readOnly') : t('chat.needApproval')}</p>
        )}
      </div>

      <Modal
        open={!!reporting}
        onClose={() => setReporting(null)}
        title={t('chat.reportTitle')}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setReporting(null)}>{t('common.cancel')}</Button>
            <Button
              variant="danger"
              icon={Flag}
              disabled={!reason}
              onClick={async () => {
                await reportMessage(user, reporting, t(reason))
                setReporting(null)
                setReason('')
                toast(t('chat.reported'))
              }}
            >
              {t('chat.report')}
            </Button>
          </>
        }
      >
        <p className="mb-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">"{reporting?.translations?.[lang] || reporting?.text}"</p>
        <Select value={reason} onChange={(e) => setReason(e.target.value)} aria-label={t('chat.reason')}>
          <option value="">{t('chat.reason')}</option>
          {reasons.map((r) => (
            <option key={r} value={r}>{t(r)}</option>
          ))}
        </Select>
        <p className="mt-3 text-xs text-slate-500">{t('chat.reportNote')}</p>
      </Modal>
    </div>
  )
}
