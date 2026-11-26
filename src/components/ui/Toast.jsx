import { createContext, useCallback, useContext, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, AlertTriangle, Info, XCircle } from 'lucide-react'

const ToastContext = createContext(() => {})

const STYLES = {
  success: { icon: CheckCircle2, cls: 'from-emerald-500 to-teal-500' },
  error: { icon: XCircle, cls: 'from-rose-500 to-red-500' },
  warning: { icon: AlertTriangle, cls: 'from-amber-400 to-orange-500' },
  info: { icon: Info, cls: 'from-brand-500 to-fuchsia-500' },
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const push = useCallback((message, type = 'success') => {
    const id = Math.random().toString(36).slice(2)
    setToasts((t) => [...t, { id, message, type }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200)
  }, [])
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:items-end sm:pr-6" aria-live="polite">
        <AnimatePresence>
          {toasts.map((t) => {
            const S = STYLES[t.type] || STYLES.info
            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 24, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 60, scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl bg-white p-3 pr-4 shadow-2xl ring-1 ring-slate-200"
              >
                <div className={`flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${S.cls} text-white`}>
                  <S.icon className="size-5" />
                </div>
                <p className="text-sm font-medium text-slate-700">{t.message}</p>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  return useContext(ToastContext)
}
