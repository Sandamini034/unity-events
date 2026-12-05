import { forwardRef, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, animate, useInView } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Loader2, X } from 'lucide-react'
import { cn, colorFor, initials } from '../../lib/utils'

// ---------- Button ----------
const VARIANTS = {
  primary:
    'text-white bg-gradient-to-r from-brand-600 to-fuchsia-500 shadow-glow hover:shadow-lg hover:brightness-110',
  secondary: 'bg-white text-slate-700 border border-slate-200 hover:border-brand-300 hover:text-brand-700 shadow-sm',
  soft: 'bg-brand-50 text-brand-700 hover:bg-brand-100',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  danger: 'bg-rose-600 text-white hover:bg-rose-700 shadow-sm',
  success: 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm',
  warm: 'text-white bg-gradient-to-r from-orange-500 to-pink-500 shadow-md hover:brightness-110',
}
const SIZES = {
  xs: 'px-2.5 py-1 text-xs rounded-lg gap-1',
  sm: 'px-3 py-1.5 text-sm rounded-xl gap-1.5',
  md: 'px-4 py-2.5 text-sm rounded-xl gap-2',
  lg: 'px-6 py-3 text-base rounded-2xl gap-2',
}

export const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', loading, icon: Icon, iconRight: IconRight, className, children, to, href, ...props },
  ref,
) {
  const cls = cn(
    'inline-flex items-center justify-center font-semibold transition-all duration-200 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none select-none whitespace-nowrap',
    VARIANTS[variant],
    SIZES[size],
    className,
  )
  const content = (
    <>
      {loading ? <Loader2 className="size-4 animate-spin" /> : Icon ? <Icon className="size-4 shrink-0" /> : null}
      {children}
      {IconRight && <IconRight className="size-4 shrink-0" />}
    </>
  )
  if (to) return <Link to={to} className={cls} {...props}>{content}</Link>
  if (href) return <a href={href} className={cls} {...props}>{content}</a>
  return (
    <button ref={ref} className={cls} disabled={loading || props.disabled} {...props}>
      {content}
    </button>
  )
})

export function IconButton({ icon: Icon, label, className, ...props }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={cn('inline-flex size-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900', className)}
      {...props}
    >
      <Icon className="size-[18px]" />
    </button>
  )
}

// ---------- Card ----------
export function Card({ className, children, hover, as: As = 'div', ...props }) {
  return (
    <As
      className={cn('card', hover && 'transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-100/60', className)}
      {...props}
    >
      {children}
    </As>
  )
}

export function CardHeader({ title, subtitle, action, icon: Icon, className }) {
  return (
    <div className={cn('flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4', className)}>
      <div className="flex min-w-0 items-center gap-3">
        {Icon && (
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Icon className="size-[18px]" />
          </div>
        )}
        <div className="min-w-0">
          <h3 className="truncate font-bold text-slate-900">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  )
}

// ---------- Badge ----------
const BADGE = {
  slate: 'bg-slate-100 text-slate-700',
  brand: 'bg-brand-100 text-brand-700',
  green: 'bg-emerald-100 text-emerald-700',
  amber: 'bg-amber-100 text-amber-800',
  red: 'bg-rose-100 text-rose-700',
  blue: 'bg-sky-100 text-sky-700',
  pink: 'bg-pink-100 text-pink-700',
  teal: 'bg-teal-100 text-teal-700',
  orange: 'bg-orange-100 text-orange-700',
}
export function Badge({ color = 'slate', icon: Icon, className, children }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold', BADGE[color], className)}>
      {Icon && <Icon className="size-3" />}
      {children}
    </span>
  )
}

// ---------- Form fields ----------
export function Field({ label, hint, error, children, className, required }) {
  return (
    <div className={className}>
      {label && (
        <label className="label">
          {label}
          {required && <span className="ml-0.5 text-rose-500">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      {error && <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>}
    </div>
  )
}

export const Input = forwardRef(function Input({ className, icon: Icon, ...props }, ref) {
  if (Icon)
    return (
      <div className="relative">
        <Icon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        <input ref={ref} className={cn('input pl-9', className)} {...props} />
      </div>
    )
  return <input ref={ref} className={cn('input', className)} {...props} />
})

export const Textarea = forwardRef(function Textarea({ className, ...props }, ref) {
  return <textarea ref={ref} className={cn('input min-h-24 resize-y', className)} {...props} />
})

export function Select({ className, children, ...props }) {
  return (
    <select className={cn('input appearance-none bg-[url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2020%2020%27%20fill%3D%27%2394a3b8%27%3E%3Cpath%20d%3D%27M5.3%207.3a1%201%200%20011.4%200L10%2010.6l3.3-3.3a1%201%200%20111.4%201.4l-4%204a1%201%200%2001-1.4%200l-4-4a1%201%200%20010-1.4z%27/%3E%3C/svg%3E")] bg-[length:1.1rem] bg-[right_0.6rem_center] bg-no-repeat pr-9', className)} {...props}>
      {children}
    </select>
  )
}

export function Toggle({ checked, onChange, label, description, disabled }) {
  return (
    <label className={cn('flex cursor-pointer items-start gap-3', disabled && 'cursor-not-allowed opacity-60')}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors',
          checked ? 'bg-gradient-to-r from-brand-600 to-fuchsia-500' : 'bg-slate-300',
        )}
      >
        <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 30 }} className={cn('inline-block size-5 rounded-full bg-white shadow', checked ? 'ml-[22px]' : 'ml-0.5')} />
      </button>
      {(label || description) && (
        <span>
          {label && <span className="block text-sm font-semibold text-slate-800">{label}</span>}
          {description && <span className="block text-xs text-slate-500">{description}</span>}
        </span>
      )}
    </label>
  )
}

export function Checkbox({ checked, onChange, label, className }) {
  return (
    <label className={cn('flex cursor-pointer items-start gap-2.5 text-sm text-slate-700', className)}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-4 shrink-0 rounded accent-brand-600" />
      <span>{label}</span>
    </label>
  )
}

// ---------- Avatar ----------
export function Avatar({ name = '', size = 'md', className, ring }) {
  const sizes = { xs: 'size-6 text-[10px]', sm: 'size-8 text-xs', md: 'size-10 text-sm', lg: 'size-14 text-lg', xl: 'size-20 text-2xl' }
  return (
    <div
      className={cn('flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-bold text-white', colorFor(name), sizes[size], ring && 'ring-2 ring-white', className)}
      aria-hidden="true"
    >
      {initials(name) || '?'}
    </div>
  )
}

export function AvatarStack({ names = [], max = 4 }) {
  return (
    <div className="flex -space-x-2">
      {names.slice(0, max).map((n, i) => (
        <Avatar key={i} name={n} size="sm" ring />
      ))}
      {names.length > max && (
        <div className="flex size-8 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600 ring-2 ring-white">+{names.length - max}</div>
      )}
    </div>
  )
}

// ---------- Institution logo ----------
export function InstitutionLogo({ inst, size = 'md', className }) {
  const sizes = { sm: 'size-8 text-base rounded-lg', md: 'size-11 text-xl rounded-xl', lg: 'size-16 text-3xl rounded-2xl', xl: 'size-24 text-5xl rounded-3xl' }
  if (inst?.logoUrl)
    return <img src={inst.logoUrl} alt="" className={cn('shrink-0 object-cover', sizes[size], className)} />
  return (
    <div className={cn('flex shrink-0 items-center justify-center bg-gradient-to-br shadow-sm', inst?.color || 'from-slate-300 to-slate-400', sizes[size], className)} aria-hidden="true">
      <span className="drop-shadow-sm">{inst?.logo || '🏫'}</span>
    </div>
  )
}

// ---------- Feedback states ----------
export function Spinner({ className }) {
  return <Loader2 className={cn('size-6 animate-spin text-brand-500', className)} />
}

export function PageLoader() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="relative">
        <div className="size-14 animate-spin rounded-full border-4 border-brand-100 border-t-brand-500" />
        <div className="absolute inset-0 m-auto size-6 animate-pulse rounded-full bg-gradient-to-br from-fuchsia-400 to-orange-300" />
      </div>
    </div>
  )
}

export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cn('flex flex-col items-center justify-center px-6 py-12 text-center', className)}>
      {Icon && (
        <div className="mb-4 flex size-16 items-center justify-center rounded-3xl bg-gradient-to-br from-brand-50 to-fuchsia-50 text-brand-500">
          <Icon className="size-7" />
        </div>
      )}
      <h3 className="font-bold text-slate-800">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </motion.div>
  )
}

export function Skeleton({ className }) {
  return <div className={cn('skeleton h-4', className)} />
}

// ---------- Stats ----------
export function AnimatedNumber({ value, format = (n) => Math.round(n).toLocaleString() }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true })
  const [display, setDisplay] = useState(0)
  useEffect(() => {
    if (!inView) return
    const controls = animate(0, value || 0, { duration: 1.1, ease: 'easeOut', onUpdate: setDisplay })
    return () => controls.stop()
  }, [value, inView])
  return <span ref={ref}>{format(display)}</span>
}

export function StatCard({ icon: Icon, label, value, suffix, color = 'from-brand-500 to-fuchsia-500', hint, delay = 0 }) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.4 }} className="card relative overflow-hidden p-5">
      <div className={cn('absolute -right-6 -top-6 size-24 rounded-full bg-gradient-to-br opacity-10', color)} />
      <div className="flex items-center gap-3">
        <div className={cn('flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-md', color)}>
          <Icon className="size-5" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
          <p className="text-2xl font-extrabold text-slate-900">
            <AnimatedNumber value={value} />
            {suffix && <span className="ml-0.5 text-base font-bold text-slate-500">{suffix}</span>}
          </p>
        </div>
      </div>
      {hint && <p className="mt-3 text-xs text-slate-500">{hint}</p>}
    </motion.div>
  )
}

export function ProgressBar({ value, max = 100, color, className, label }) {
  const pct = max === Infinity ? 0 : Math.min(100, Math.round((value / Math.max(1, max)) * 100))
  const auto = pct >= 100 ? 'from-rose-500 to-red-500' : pct >= 80 ? 'from-amber-400 to-orange-500' : 'from-brand-500 to-fuchsia-500'
  return (
    <div className={className} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
          className={cn('h-full rounded-full bg-gradient-to-r', color || auto)}
        />
      </div>
    </div>
  )
}

// ---------- Tabs ----------
export function Tabs({ tabs, value, onChange, className }) {
  return (
    <div className={cn('scrollbar-thin -mx-1 flex gap-1 overflow-x-auto px-1 pb-1', className)} role="tablist">
      {tabs.map((t) => {
        const active = t.id === value
        return (
          <button
            key={t.id}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.id)}
            className={cn(
              'relative flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors',
              active ? 'text-white' : 'text-slate-600 hover:bg-white hover:text-slate-900',
            )}
          >
            {active && (
              <motion.span
                layoutId={`tab-pill-${tabs.map((x) => x.id).join('')}`}
                className="absolute inset-0 rounded-xl bg-gradient-to-r from-brand-600 to-fuchsia-500 shadow-md"
                transition={{ type: 'spring', stiffness: 400, damping: 32 }}
              />
            )}
            <span className="relative flex items-center gap-2">
              {t.icon && <t.icon className="size-4" />}
              {t.label}
              {t.count > 0 && (
                <span className={cn('rounded-full px-1.5 text-[11px] font-bold', active ? 'bg-white/25 text-white' : 'bg-brand-100 text-brand-700')}>{t.count}</span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}

// ---------- Modal ----------
export function Modal({ open, onClose, title, children, footer, size = 'md' }) {
  const sizes = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose?.()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, y: 40, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className={cn('relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl', sizes[size])}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h2 className="text-lg font-bold text-slate-900">{title}</h2>
              <IconButton icon={X} label="Close" onClick={onClose} />
            </div>
            <div className="scrollbar-thin overflow-y-auto px-6 py-5">{children}</div>
            {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-4">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// ---------- Layout helpers ----------
export function PageHeader({ title, subtitle, actions, icon: Icon, className }) {
  return (
    <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className={cn('mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className="flex items-center gap-3">
        {Icon && (
          <div className="hidden size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-fuchsia-500 text-white shadow-glow sm:flex">
            <Icon className="size-6" />
          </div>
        )}
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </motion.div>
  )
}

export const stagger = {
  container: { hidden: {}, show: { transition: { staggerChildren: 0.06 } } },
  item: { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' } } },
}

export function Alert({ color = 'brand', icon: Icon, title, children, action, className }) {
  const colors = {
    brand: 'bg-brand-50 border-brand-200 text-brand-900',
    amber: 'bg-amber-50 border-amber-200 text-amber-900',
    red: 'bg-rose-50 border-rose-200 text-rose-900',
    green: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    blue: 'bg-sky-50 border-sky-200 text-sky-900',
  }
  return (
    <div className={cn('flex flex-col gap-3 rounded-2xl border px-4 py-3 sm:flex-row sm:items-center', colors[color], className)}>
      <div className="flex flex-1 items-start gap-3">
        {Icon && <Icon className="mt-0.5 size-5 shrink-0" />}
        <div className="text-sm">
          {title && <p className="font-bold">{title}</p>}
          {children && <div className="opacity-90">{children}</div>}
        </div>
      </div>
      {action}
    </div>
  )
}
