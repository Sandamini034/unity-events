import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, MailCheck } from 'lucide-react'
import AuthShell from './AuthShell'
import { Button, Field, Input, Alert } from '../../components/ui'
import { useAuth } from '../../context/AuthContext'
import { useI18n } from '../../i18n'
import { errorText } from '../../lib/errors'
import { IS_DEMO } from '../../lib/config'

export default function ForgotPassword() {
  const { t } = useI18n()
  const { resetPassword } = useAuth()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await resetPassword(email)
      setSent(true)
    } catch (err) {
      setError(errorText(t, err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <AuthShell title={t('auth.resetTitle')} subtitle={t('auth.resetSubtitle')}>
      {sent ? (
        <Alert color="green" icon={MailCheck} title={t('auth.resetSent')}>
          {IS_DEMO ? t('demo.resetText') : t('auth.resetSentText')}
        </Alert>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Field label={t('auth.email')}>
            <Input icon={Mail} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
          <Button type="submit" size="lg" className="w-full" loading={busy}>{t('auth.sendReset')}</Button>
        </form>
      )}
      <p className="mt-6 text-center text-sm">
        <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-800">{t('auth.backToLogin')}</Link>
      </p>
    </AuthShell>
  )
}
