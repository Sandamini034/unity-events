import { useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Mail, Lock, ArrowRight, Sparkles } from 'lucide-react'
import AuthShell, { GoogleIcon } from './AuthShell'
import { Button, Field, Input, Avatar, Badge } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useI18n } from '../../i18n'
import { errorText } from '../../lib/errors'
import { IS_DEMO } from '../../lib/config'
import { DEMO_ACCOUNTS } from '../../lib/seed'
import { useCollection } from '../../hooks/useData'

function DemoAccounts({ onPick, busy }) {
  const { t } = useI18n()
  const { data: users } = useCollection('users')
  const byId = Object.fromEntries(users.map((u) => [u.id, u]))
  return (
    <div className="mt-8 rounded-2xl border border-dashed border-amber-300 bg-amber-50/60 p-4">
      <p className="flex items-center gap-1.5 text-sm font-bold text-amber-900">
        <Sparkles className="size-4" /> {t('demo.tryTitle')}
      </p>
      <p className="mt-0.5 text-xs text-amber-800">{t('demo.tryText')}</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {DEMO_ACCOUNTS.map((a, i) => {
          const u = byId[a.uid]
          if (!u) return null
          return (
            <motion.button
              key={a.uid}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              disabled={busy}
              onClick={() => onPick(a.uid)}
              className="flex items-center gap-2.5 rounded-xl bg-white p-2.5 text-left shadow-sm ring-1 ring-amber-200 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-brand-300 disabled:opacity-60"
            >
              <Avatar name={u.name} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-800">{u.name}</p>
                <Badge color="amber">{t(`demo.role.${a.label}`)}</Badge>
              </div>
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}

export default function Login() {
  const { t } = useI18n()
  const { signIn, signInWithGoogle, signInAs, user, needsProfile } = useAuth()
  const [params] = useSearchParams()
  const next = params.get('next') || '/dashboard'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const run = async (fn) => {
    setError('')
    setBusy(true)
    try {
      await fn()
    } catch (e) {
      setError(errorText(t, e))
    } finally {
      setBusy(false)
    }
  }

  // Once signed in (and the profile has loaded), go where the user wanted to go
  if (needsProfile) return <Navigate to="/onboarding" replace />
  if (user) return <Navigate to={next} replace />

  return (
    <AuthShell title={t('auth.welcomeBack')} subtitle={t('auth.loginSubtitle')}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          run(() => signIn(email, password))
        }}
        className="space-y-4"
      >
        <Field label={t('auth.email')}>
          <Input icon={Mail} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@school.lk" />
        </Field>
        <Field label={t('auth.password')}>
          <Input icon={Lock} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
        </Field>
        <div className="flex justify-end">
          <Link to="/forgot" className="text-sm font-semibold text-brand-600 hover:text-brand-800">{t('auth.forgot')}</Link>
        </div>
        {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700" role="alert">{error}</p>}
        <Button type="submit" className="w-full" size="lg" loading={busy} iconRight={ArrowRight}>
          {t('auth.login')}
        </Button>
      </form>
      <div className="my-5 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
        <span className="h-px flex-1 bg-slate-200" /> {t('common.or')} <span className="h-px flex-1 bg-slate-200" />
      </div>
      <Button variant="secondary" className="w-full" size="lg" onClick={() => run(signInWithGoogle)} disabled={busy}>
        <GoogleIcon /> {t('auth.google')}
      </Button>
      <p className="mt-6 text-center text-sm text-slate-500">
        {t('auth.noAccount')}{' '}
        <Link to="/signup" className="font-semibold text-brand-600 hover:text-brand-800">{t('auth.signup')}</Link>
      </p>
      {IS_DEMO && <DemoAccounts busy={busy} onPick={(uid) => run(() => signInAs(uid))} />}
    </AuthShell>
  )
}
