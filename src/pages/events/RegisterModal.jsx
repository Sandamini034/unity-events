import { useState } from 'react'
import { Ticket, ShieldCheck } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useI18n } from '../../i18n'
import { Modal, Button, Field, Input, Select, Textarea, Alert } from '../../components/ui'
import { registerForEvent } from '../../lib/api'
import { errorText } from '../../lib/errors'

export default function RegisterModal({ open, onClose, event, onDone }) {
  const { user, institution } = useAuth()
  const { t } = useI18n()
  const [answers, setAnswers] = useState({})
  const [type, setType] = useState(event.registrationMode || 'individual')
  const [teamName, setTeamName] = useState('')
  const [teamMembers, setTeamMembers] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const status = await registerForEvent(user, event, { answers, type, teamName, teamMembers })
      onDone(status)
    } catch (err) {
      setError(errorText(t, err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('reg.title')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" form="reg-form" icon={Ticket} loading={busy}>{t('reg.confirm')}</Button>
        </>
      }
    >
      <form id="reg-form" onSubmit={submit} className="space-y-4">
        <div className="rounded-2xl bg-gradient-to-br from-brand-50 to-fuchsia-50 p-4">
          <p className="font-bold text-slate-900">{event.title}</p>
          <p className="text-sm text-slate-600">{user.name} · {institution?.name}</p>
        </div>
        {event.registrationMode !== 'individual' && (
          <Field label={t('reg.as')}>
            <Select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="individual">{t('regMode.individual')}</option>
              <option value={event.registrationMode}>{t(`regMode.${event.registrationMode}`)}</option>
            </Select>
          </Field>
        )}
        {type === 'team' && (
          <>
            <Field label={t('reg.teamName')} required>
              <Input required value={teamName} onChange={(e) => setTeamName(e.target.value)} />
            </Field>
            <Field label={t('reg.teamMembers')} hint={t('reg.teamMembersHint')}>
              <Textarea rows={2} value={teamMembers} onChange={(e) => setTeamMembers(e.target.value)} />
            </Field>
          </>
        )}
        {type === 'institution' && <Alert color="blue">{t('reg.institutionNote', { inst: institution?.name })}</Alert>}
        {event.customQuestions?.map((q) => (
          <Field key={q.id} label={q.label} required={q.required && !q.sensitive} hint={q.sensitive ? t('reg.optionalSensitive') : undefined}>
            {q.type === 'select' ? (
              <Select required={q.required && !q.sensitive} value={answers[q.id] || ''} onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}>
                <option value="">{t('common.choose')}</option>
                {q.options?.filter(Boolean).map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </Select>
            ) : (
              <Input required={q.required && !q.sensitive} value={answers[q.id] || ''} onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))} />
            )}
          </Field>
        ))}
        <p className="flex items-start gap-2 text-xs text-slate-500">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" /> {event.autoApprove ? t('reg.autoNote') : t('reg.approvalNote')}
        </p>
        {error && <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
      </form>
    </Modal>
  )
}
