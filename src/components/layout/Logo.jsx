import { Link } from 'react-router-dom'
import { cn } from '../../lib/utils'

export function LogoMark({ className }) {
  return (
    <svg viewBox="0 0 64 64" className={cn('size-9', className)} aria-hidden="true">
      <defs>
        <linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7c3aed" />
          <stop offset="1" stopColor="#ec4899" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="url(#logo-g)" />
      <circle cx="24" cy="26" r="11" fill="none" stroke="#fff" strokeWidth="4" />
      <circle cx="40" cy="26" r="11" fill="none" stroke="#fde68a" strokeWidth="4" />
      <circle cx="32" cy="40" r="11" fill="none" stroke="#5eead4" strokeWidth="4" />
    </svg>
  )
}

export default function Logo({ to = '/', className, light }) {
  return (
    <Link to={to} className={cn('flex items-center gap-2.5', className)} aria-label="UnityEvents home">
      <LogoMark />
      <span className={cn('text-lg font-extrabold tracking-tight', light ? 'text-white' : 'text-slate-900')}>
        Unity<span className="text-gradient">Events</span>
      </span>
    </Link>
  )
}
