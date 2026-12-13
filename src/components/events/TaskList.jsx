import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Circle, CheckCircle2, Hourglass, MessageSquare, Send, Trash2, CalendarClock, ChevronDown, UsersRound } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useI18n } from '../../i18n'
import { useToast } from '../ui/Toast'
import { Avatar, Badge, Button, Input, InstitutionLogo } from '../ui'
import { postTaskUpdate, deleteTask } from '../../lib/api'
import { TASK_STATUSES, statusOf, isOverdue, isMyTask } from '../../lib/tasks'
import { errorText } from '../../lib/errors'
import { cn, fmtDate, timeAgo } from '../../lib/utils'

export const STATUS_STYLE = {
  todo: { icon: Circle, badge: 'slate', on: 'bg-slate-700 text-white ring-slate-700' },
  doing: { icon: Hourglass, badge: 'amber', on: 'bg-amber-500 text-white ring-amber-500' },
  done: { icon: CheckCircle2, badge: 'green', on: 'bg-emerald-500 text-white ring-emerald-500' },
}

export function TaskStatusBadge({ task }) {
  const { t } = useI18n()
  const s = statusOf(task)
  return <Badge color={STATUS_STYLE[s].badge} icon={STATUS_STYLE[s].icon}>{t(`task.status.${s}`)}</Badge>
}

export function DueBadge({ task }) {
  const { t, lang } = useI18n()
  if (!task.dueAt) return null
  if (isOverdue(task)) return <Badge color="red" icon={CalendarClock}>{t('task.overdue')} · {fmtDate(task.dueAt, lang, { year: undefined })}</Badge>
  return <Badge color="blue" icon={CalendarClock}>{t('task.dueOn', { date: fmtDate(task.dueAt, lang, { year: undefined }) })}</Badge>
}

// Who the task is for: a person, a team or an organising institution
function Assignee({ task, instMap, stillIn, teamGone }) {
  const { t } = useI18n()
  if (task.teamId) {
    return (
      <>
        <span className="flex max-w-full items-center gap-1.5 rounded-full bg-violet-50 py-0.5 pl-1.5 pr-2.5 text-xs font-semibold text-violet-800 ring-1 ring-violet-100" title={t('task.team')}>
          <UsersRound className="size-3.5 shrink-0" />
          <span className="truncate">{task.teamName || t('task.team')}</span>
          <span className="shrink-0 font-normal text-violet-500">· {task.teamMemberIds?.length || 0}</span>
        </span>
        {teamGone && <Badge color="amber">{t('task.teamGone')}</Badge>}
      </>
    )
  }
  if (task.assigneeId) {
    return (
      <>
        <span className="flex max-w-full items-center gap-1.5 rounded-full bg-sky-50 py-0.5 pl-0.5 pr-2.5 text-xs font-semibold text-sky-800 ring-1 ring-sky-100" title={t('task.participant')}>
          <Avatar name={task.assigneeName} size="xs" />
          <span className="truncate">{task.assigneeName}</span>
        </span>
        {!stillIn && <Badge color="amber">{t('task.notRegistered')}</Badge>}
      </>
    )
  }
  return (
    <span className="flex max-w-full items-center gap-1.5 rounded-full bg-slate-100 py-0.5 pl-0.5 pr-2.5 text-xs font-semibold text-slate-600">
      <InstitutionLogo inst={instMap[task.institutionId]} size="sm" className="!size-5 !rounded-full !text-[10px]" />
      <span className="truncate">{instMap[task.institutionId]?.name}</span>
    </span>
  )
}

// To do / In progress / Done
function StatusSwitch({ task, onPick, busy }) {
  const { t } = useI18n()
  const current = statusOf(task)
  return (
    <div className="flex flex-wrap gap-1" role="group" aria-label={t('task.statusLabel')}>
      {TASK_STATUSES.map((s) => {
        const Icon = STATUS_STYLE[s].icon
        const on = s === current
        return (
          <button
            key={s}
            type="button"
            disabled={busy || on}
            aria-pressed={on}
            onClick={() => onPick(s)}
            className={cn(
              'flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 transition',
              on ? STATUS_STYLE[s].on : 'bg-white text-slate-600 ring-slate-200 hover:ring-brand-300 hover:text-brand-700',
            )}
          >
            <Icon className="size-3.5" /> {t(`task.status.${s}`)}
          </button>
        )
      })}
    </div>
  )
}

function Updates({ task, canUpdate, send, busy }) {
  const { t, lang } = useI18n()
  const [text, setText] = useState('')
  const list = task.updates || []
  return (
    <div className="mt-3 space-y-3 rounded-xl bg-slate-50 p-3">
      {list.length === 0 ? (
        <p className="text-xs text-slate-500">{t('task.noUpdates')}</p>
      ) : (
        <ul className="space-y-2.5">
          {list.map((u, i) => (
            <li key={i} className="flex gap-2">
              <Avatar name={u.name} size="xs" className="mt-0.5" />
              <div className="min-w-0 flex-1 text-xs">
                <p className="text-slate-500">
                  <span className="font-bold text-slate-800">{u.name}</span> · {timeAgo(u.at, lang)}
                </p>
                {u.status && (
                  <p className="mt-0.5 flex flex-wrap items-center gap-1 text-slate-600">
                    {t('task.movedTo')} <TaskStatusBadge task={{ status: u.status }} />
                  </p>
                )}
                {u.text && <p className="mt-0.5 whitespace-pre-line break-words text-sm text-slate-800">{u.text}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
      {canUpdate && (
        <form
          className="flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!text.trim()) return
            if (await send({ text })) setText('')
          }}
        >
          <Input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder={t('task.updatePh')} aria-label={t('task.addUpdate')} className="flex-1 bg-white text-sm" />
          <Button type="submit" size="sm" icon={Send} loading={busy} disabled={!text.trim()}>{t('task.send')}</Button>
        </form>
      )}
    </div>
  )
}

// One task. `canManage`: the viewer (a coordinator) adds/assigns/deletes tasks for this event.
// `mine`: the task is given to the viewer or to a team they are in; they can change its status and post updates.
export function TaskItem({ task, event, instMap, canManage, stillIn = true, teamGone = false }) {
  const { user } = useAuth()
  const { t } = useI18n()
  const toast = useToast()
  const mine = isMyTask(task, user?.id)
  const canUpdate = canManage || mine
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const status = statusOf(task)
  const count = task.updates?.length || 0

  const send = async (change) => {
    setBusy(true)
    try {
      await postTaskUpdate(user, event, task, change)
      if (change.status === 'done' && mine) toast(t('task.doneToast'))
      else if (change.text) toast(t('task.updateSent'))
      return true
    } catch (e) {
      toast(errorText(t, e), 'error')
      return false
    } finally {
      setBusy(false)
    }
  }

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 10 }}
      className={cn(
        'rounded-2xl p-3 ring-1 transition',
        status === 'done' ? 'bg-emerald-50/60 ring-emerald-100' : isOverdue(task) ? 'bg-rose-50/40 ring-rose-200' : 'bg-white ring-slate-200',
      )}
    >
      <div className="flex items-start gap-3">
        {(() => {
          const Icon = STATUS_STYLE[status].icon
          return <Icon className={cn('mt-0.5 size-5 shrink-0', status === 'done' ? 'text-emerald-500' : status === 'doing' ? 'text-amber-500' : 'text-slate-300')} aria-hidden="true" />
        })()}
        <div className="min-w-0 flex-1">
          <p className={cn('break-words text-sm font-semibold', status === 'done' ? 'text-slate-400 line-through' : 'text-slate-800')}>{task.title}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {(canManage || !mine || task.teamId) && <Assignee task={task} instMap={instMap} stillIn={stillIn} teamGone={teamGone} />}
            <DueBadge task={task} />
            {task.createdByName && <span className="text-[11px] text-slate-400">{t('task.addedBy', { name: task.createdByName })}</span>}
          </div>
        </div>
        {canManage && (
          <button
            onClick={() => deleteTask(task).catch((e) => toast(errorText(t, e), 'error'))}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-rose-50 hover:text-rose-600"
            aria-label={t('common.delete')}
          >
            <Trash2 className="size-4" />
          </button>
        )}
      </div>
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 sm:pl-8">
        {canUpdate ? <StatusSwitch task={task} busy={busy} onPick={(s) => send({ status: s })} /> : <TaskStatusBadge task={task} />}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50"
        >
          <MessageSquare className="size-3.5" /> {canUpdate && count === 0 ? t('task.addUpdate') : t('task.updates', { n: count })}
          <ChevronDown className={cn('size-3.5 transition', open && 'rotate-180')} />
        </button>
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden sm:pl-8">
            <Updates task={task} canUpdate={canUpdate} send={send} busy={busy} />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  )
}
