import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { KeyRound, Building2, ArrowRight, LogOut } from 'lucide-react'
import AuthShell from './AuthShell'
import { ProfileFields, InstitutionFields, ConsentBox } from './forms'
import { Button, Field, Input, PageLoader, Card } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useI18n } from '../../i18n'
import { useToast } from '../../components/ui/Toast'
import { createProfile, joinInstitution, registerInstitution, isAdmin } from '../../lib/api'
import { errorText } from '../../lib/errors'

function CompleteProfile() {
  const { t, lang } = useI18n()
  const { authUser, signOut } = useAuth()
  const [form, setForm] = useState({ name: authUser.displayName || '', preferredLanguage: lang, grade: '', inviteCode: '', under18: false, consent: false })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    if (!form.consent) return setError(t('auth.needConsent'))
    setBusy(true)
    setError('')
    try {
      await createProfile(authUser, { ...form, preferredLanguage: lang })
    } catch (err) {
      setError(errorText(t, err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <AuthShell title={t('onb.profileTitle')} subtitle={t('onb.profileSubtitle')}>
      <form onSubmit={submit} className="space-y-4">
        <ProfileFields form={form} set={set} />
        <ConsentBox checked={form.consent} onChange={(v) => set('consent', v)} />
        {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
        <Button type="submit" size="lg" className="w-full" loading={busy} iconRight={ArrowRight}>{t('common.continue')}</Button>
        <Button type="button" variant="ghost" className="w-full" icon={LogOut} onClick={signOut}>{t('nav.signOut')}</Button>
      </form>
    </AuthShell>
  )
}

export function JoinOrRegister({ onDone }) {
  const { t } = useI18n()
  const { user } = useAuth()
  const toast = useToast()
  const [code, setCode] = useState('')
  const [form, setForm] = useState({ instName: '', instType: 'school', instDistrict: 'Colombo', instDescription: '', instLogo: '🏫', instColor: 'from-violet-500 to-fuchsia-500' })
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const join = async (e) => {
    e.preventDefault()
    setBusy('join')
    setError('')
    try {
      const inst = await joinInstitution(user, code)
      toast(t('onb.joined', { name: inst.name }))
      onDone?.()
    } catch (err) {
      setError(errorText(t, err))
    } finally {
      setBusy('')
    }
  }
  const register = async (e) => {
    e.preventDefault()
    setBusy('reg')
    setError('')
    try {
      await registerInstitution(user, { name: form.instName, type: form.instType, district: form.instDistrict, description: form.instDescription, logo: form.instLogo, color: form.instColor })
      // An admin's own institution is approved straight away
      toast(isAdmin(user) ? t('n.instApproved.body', { name: form.instName.trim() }) : t('onb.registered'))
      onDone?.()
    } catch (err) {
      setError(errorText(t, err))
    } finally {
      setBusy('')
    }
  }
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <Card className="p-6">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400 to-emerald-500 text-white"><KeyRound className="size-5" /></div>
          <div>
            <h3 className="font-bold text-slate-900">{t('onb.joinTitle')}</h3>
            <p className="text-xs text-slate-500">{t('onb.joinText')}</p>
          </div>
        </div>
        <form onSubmit={join} className="space-y-3">
          <Field label={t('auth.inviteCode')}>
            <Input required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className="font-mono text-lg tracking-[0.3em]" placeholder="ABC123" />
          </Field>
          <Button type="submit" className="w-full" loading={busy === 'join'}>{t('onb.join')}</Button>
        </form>
      </Card>
      <Card className="p-6">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-fuchsia-500 text-white"><Building2 className="size-5" /></div>
          <div>
            <h3 className="font-bold text-slate-900">{t('onb.registerTitle')}</h3>
            <p className="text-xs text-slate-500">{t('onb.registerText')}</p>
          </div>
        </div>
        <form onSubmit={register} className="space-y-3">
          <InstitutionFields form={form} set={set} />
          <Button type="submit" variant="warm" className="w-full" loading={busy === 'reg'}>{t('onb.register')}</Button>
        </form>
      </Card>
      {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 lg:col-span-2">{error}</p>}
    </div>
  )
}

export default function Onboarding() {
  const { t } = useI18n()
  const { authUser, user, loading, needsProfile } = useAuth()
  const navigate = useNavigate()
  if (loading) return <PageLoader />
  if (!authUser) return <Navigate to="/login" replace />
  if (needsProfile) return <CompleteProfile />
  if (user?.institutionId || user?.role === 'admin') return <Navigate to="/dashboard" replace />
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-5xl">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-extrabold text-slate-900">{t('onb.title', { name: user.name.split(' ')[0] })}</h1>
        <p className="mt-2 text-slate-500">{t('onb.subtitle')}</p>
      </div>
      <JoinOrRegister onDone={() => navigate('/dashboard')} />
      <div className="mt-6 text-center">
        <Button variant="ghost" to="/dashboard">{t('onb.skip')}</Button>
      </div>
    </motion.div>
  )
}
