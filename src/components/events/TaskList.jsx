import { motion, AnimatePresence } from 'framer-motion'
import { Check } from 'lucide-react'
import { useI18n } from '../../i18n'
import { useToast } from '../ui/Toast'
import { setTaskDone } from '../../lib/api'
import { errorText } from '../../lib/errors'
import { cn } from '../../lib/utils'

// The tick box of one task. `thank` shows a thank-you message when a participant finishes a task.
export function TaskTick({ task, thank = false }) {
  const { t } = useI18n()
  const toast = useToast()
  const toggle = async () => {
    try {
      await setTaskDone(task, !task.done)
      if (thank && !task.done) toast(t('task.doneToast'))
    } catch (e) {
      toast(errorText(t, e), 'error')
    }
  }
  return (
    <button
      type="button"
      onClick={toggle}
      className={cn(
        'flex size-6 shrink-0 items-center justify-center rounded-lg border-2 transition',
        task.done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 bg-white hover:border-brand-400',
      )}
      aria-label={task.done ? t('plan.markUndone') : t('plan.markDone')}
      aria-pressed={!!task.done}
    >
      {task.done && <Check className="size-4" />}
    </button>
  )
}

// The tasks the organisers gave to the signed-in participant
export function MyTaskList({ tasks, className }) {
  return (
    <ul className={cn('space-y-2', className)}>
      <AnimatePresence initial={false}>
        {tasks.map((task) => (
          <motion.li
            key={task.id}
            layout
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            className={cn('flex items-center gap-3 rounded-2xl p-3 ring-1 transition', task.done ? 'bg-emerald-50/60 ring-emerald-100' : 'bg-white ring-slate-200')}
          >
            <TaskTick task={task} thank />
            <span className={cn('min-w-0 flex-1 break-words text-sm font-medium', task.done ? 'text-slate-400 line-through' : 'text-slate-800')}>{task.title}</span>
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  )
}
