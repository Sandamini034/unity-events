import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Mail, Lock, UserPlus, Building2, ArrowRight } from 'lucide-react'
import AuthShell, { GoogleIcon } from './AuthShell'
import { ProfileFields, InstitutionFields, ConsentBox } from './forms'
import { Button, Field, Input } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useI18n } from '../../i18n'
import { createProfile, registerInstitution } from '../../lib/api'
import { errorText } from '../../lib/errors'
import { cn } from '../../lib/utils'

export default function Signup() {
  const { t, lang } = useI18n()
  const { signUp, signInWithGoogle, deleteAccount, user, needsProfile } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [mode, setMode] = useState(params.get('mode') === 'institution' ? 'institution' : 'member')
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    preferredLanguage: lang,
    grade: '',
    inviteCode: params.get('code') || '',
    under18: false,
    consent: false,
    instName: '',
    instType: 'school',
    instDistrict: 'Colombo',
    instDescription: '',
    instLogo: '🏫',
    instColor: 'from-violet-500 to-fuchsia-500',
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.consent) return setError(t('auth.needConsent'))
    if (form.password.length < 6) return setError(t('err.auth.weakPassword'))
    setBusy(true)
    let created = false
    try {
      const authUser = await signUp(form.email, form.password)
      created = true
      const profile = await createProfile(authUser, {
        ...form,
        inviteCode: mode === 'member' ? form.inviteCode : '',
        preferredLanguage: lang,
      })
      if (mode === 'institution') {
        await registerInstitution({ id: authUser.uid, ...profile }, {
          name: form.instName,
          type: form.instType,
          district: form.instDistrict,
          description: form.instDescription,
          logo: form.instLogo,
          color: form.instColor,
        })
      }
      navigate('/dashboard', { replace: true })
    } catch (err) {
      // An invalid invite code should not leave a half-created account behind
      if (created && err?.message === 'err.invalidCode') {
        navigate('/onboarding', { replace: true })
        return
      }
      if (created && !err?.message?.startsWith('err.')) await deleteAccount().catch(() => {})
      setError(errorText(t, err))
    } finally {
      setBusy(false)
    }
  }

  const google = async () => {
    setError('')
    try {
      await signInWithGoogle()
      navigate('/onboarding', { replace: true })
    } catch (err) {
      setError(errorText(t, err))
    }
  }

  if (!busy && needsProfile) return <Navigate to="/onboarding" replace />
  if (!busy && user) return <Navigate to="/dashboard" replace />

  return (
    <AuthShell title={t('auth.createAccount')} subtitle={t('auth.signupSubtitle')}>
      <div className="mb-6 grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5">
        {[
          { id: 'member', icon: UserPlus, label: t('auth.modeMember') },
          { id: 'institution', icon: Building2, label: t('auth.modeInstitution') },
        ].map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMode(m.id)}
            className={cn('relative flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition', mode === m.id ? 'text-brand-700' : 'text-slate-500 hover:text-slate-800')}
          >
            {mode === m.id && <motion.span layoutId="signup-mode" className="absolute inset-0 rounded-xl bg-white shadow-sm" />}
            <m.icon className="relative size-4" />
            <span className="relative">{m.label}</span>
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={t('auth.email')} required>
            <Input icon={Mail} type="email" required autoComplete="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="you@school.lk" />
          </Field>
          <Field label={t('auth.password')} required hint={t('auth.passwordHint')}>
            <Input icon={Lock} type="password" required autoComplete="new-password" value={form.password} onChange={(e) => set('password', e.target.value)} placeholder="••••••••" />
          </Field>
        </div>
        <ProfileFields form={form} set={set} />

        <AnimatePresence initial={false}>
          {mode === 'institution' && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="mt-2 rounded-2xl border border-brand-100 bg-brand-50/40 p-4">
                <p className="mb-3 text-sm font-bold text-brand-800">{t('auth.instSection')}</p>
                <InstitutionFields form={form} set={set} />
                <p className="mt-3 text-xs text-brand-800/80">{t('auth.instReview')}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <ConsentBox checked={form.consent} onChange={(v) => set('consent', v)} />
        {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700" role="alert">{error}</p>}
        <Button type="submit" size="lg" className="w-full" loading={busy} iconRight={ArrowRight}>
          {t('auth.createAccount')}
        </Button>
      </form>
      <div className="my-5 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
        <span className="h-px flex-1 bg-slate-200" /> {t('common.or')} <span className="h-px flex-1 bg-slate-200" />
      </div>
      <Button variant="secondary" size="lg" className="w-full" onClick={google}>
        <GoogleIcon /> {t('auth.googleSignup')}
      </Button>
      <p className="mt-6 text-center text-sm text-slate-500">
        {t('auth.haveAccount')}{' '}
        <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-800">{t('auth.login')}</Link>
      </p>
    </AuthShell>
  )
}
