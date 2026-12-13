import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { UserCircle2, Save, Download, Trash2, ShieldCheck, Bell, RotateCcw, Languages, Building2, KeyRound, FlaskConical } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useI18n } from '../i18n'
import { Avatar, Badge, Button, Card, CardHeader, Field, Input, Modal, PageHeader, Select, Toggle, Alert, InstitutionLogo } from '../components/ui'
import { useToast } from '../components/ui/Toast'
import { db, resetDemoData } from '../lib/db'
import { deleteMyData, exportMyData } from '../lib/api'
import { IS_DEMO, LANGS, LANG_LABELS } from '../lib/config'
import { ROLE_BADGE } from '../lib/constants'
import { roleOf } from '../lib/roles'
import { downloadFile, fmtDate } from '../lib/utils'
import { errorText } from '../lib/errors'

export default function Profile() {
  const { user, institution, deleteAccount, assertRecentLogin, resetPassword, signOut } = useAuth()
  const { t, lang, setLang } = useI18n()
  const toast = useToast()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: user.name, preferredLanguage: user.preferredLanguage || lang, grade: user.grade || '' })
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [confirmText, setConfirmText] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)

  useEffect(() => setForm({ name: user.name, preferredLanguage: user.preferredLanguage || 'en', grade: user.grade || '' }), [user.name, user.preferredLanguage, user.grade])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const dirty = form.name !== user.name || form.preferredLanguage !== user.preferredLanguage || form.grade !== (user.grade || '')

  const save = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return toast(t('profile.nameRequired'), 'error')
    setSaving(true)
    try {
      await db.update('users', user.id, { name: form.name.trim(), preferredLanguage: form.preferredLanguage, grade: form.grade.trim() })
      setLang(form.preferredLanguage)
      toast(t('profile.saved'))
    } catch (err) {
      toast(errorText(t, err), 'error')
    } finally {
      setSaving(false)
    }
  }

  const toggleBrowser = async (on) => {
    if (on && typeof Notification !== 'undefined' && Notification.permission !== 'granted') {
      const perm = await Notification.requestPermission()
      if (perm !== 'granted') return toast(t('profile.notifyDenied'), 'error')
    }
    if (on && typeof Notification === 'undefined') return toast(t('profile.notifyUnsupported'), 'error')
    await db.update('users', user.id, { notifyBrowser: on })
    toast(on ? t('profile.notifyOn') : t('profile.notifyOff'))
  }

  const exportData = async () => {
    const data = await exportMyData(user)
    downloadFile(`unityevents-my-data-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data, null, 2), 'application/json')
    toast(t('profile.exported'))
  }

  const sendReset = async () => {
    try {
      const res = await resetPassword(user.email)
      toast(res?.demoPassword ? t('demo.resetText') : t('auth.resetSentText'))
    } catch (err) {
      toast(errorText(t, err), 'error')
    }
  }

  const removeAccount = async () => {
    setDeleting(true)
    try {
      // Firebase asks for a recent sign-in: check first so nothing is half-deleted
      assertRecentLogin()
      await deleteMyData(user)
      await deleteAccount()
      toast(t('profile.deleted'))
      navigate('/', { replace: true })
    } catch (err) {
      toast(errorText(t, err), 'error')
      setDeleting(false)
    }
  }

  const resetDemo = async () => {
    resetDemoData()
    await signOut()
    navigate('/login', { replace: true })
  }

  const roleColor = ROLE_BADGE[roleOf(user)] || 'teal'

  return (
    <div>
      <PageHeader icon={UserCircle2} title={t('profile.title')} subtitle={t('profile.subtitle')} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_1fr]">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="overflow-hidden">
            <div className="h-24 bg-gradient-to-br from-brand-500 via-fuchsia-500 to-orange-400" />
            <div className="-mt-10 px-5 pb-5 text-center">
              <Avatar name={user.name} size="xl" className="mx-auto ring-4 ring-white" />
              <p className="mt-3 text-lg font-extrabold text-slate-900">{user.name}</p>
              <p className="text-sm text-slate-500">{user.email}</p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <Badge color={roleColor}>{t(`role.${roleOf(user)}`)}</Badge>
                {!user.approved && <Badge color="amber">{t('profile.awaiting')}</Badge>}
                {user.under18 && <Badge color="blue">{t('profile.under18')}</Badge>}
              </div>
              {institution && (
                <Link to={`/institutions/${institution.id}`} className="mt-4 flex items-center gap-3 rounded-2xl bg-slate-50 p-3 text-left transition hover:bg-slate-100">
                  <InstitutionLogo inst={institution} size="sm" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold text-slate-800">{institution.name}</span>
                    <span className="block text-xs text-slate-500">{institution.district}</span>
                  </span>
                </Link>
              )}
              {!institution && (
                <Button variant="soft" size="sm" icon={Building2} className="mt-4" to="/dashboard">{t('profile.joinInst')}</Button>
              )}
              <p className="mt-4 text-xs text-slate-400">{t('profile.memberSince', { date: fmtDate(user.createdAt, lang) })}</p>
            </div>
          </Card>
        </motion.div>

        <div className="space-y-6">
          <Card as="form" onSubmit={save}>
            <CardHeader title={t('profile.details')} icon={UserCircle2} />
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
              <Field label={t('auth.name')} required>
                <Input value={form.name} onChange={(e) => set('name', e.target.value)} maxLength={80} />
              </Field>
              <Field label={t('auth.grade')} hint={t('common.optional')}>
                <Input value={form.grade} onChange={(e) => set('grade', e.target.value)} placeholder={t('auth.gradePh')} maxLength={40} />
              </Field>
              <Field label={t('auth.language')} hint={t('profile.languageHint')} className="sm:col-span-2">
                <div className="grid grid-cols-3 gap-2">
                  {LANGS.map((l) => (
                    <button
                      type="button"
                      key={l}
                      onClick={() => set('preferredLanguage', l)}
                      className={`flex items-center justify-center gap-2 rounded-xl border-2 px-3 py-2.5 text-sm font-bold transition ${form.preferredLanguage === l ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-600 hover:border-brand-200'}`}
                      aria-pressed={form.preferredLanguage === l}
                    >
                      <Languages className="size-4" /> <span lang={l}>{LANG_LABELS[l]}</span>
                    </button>
                  ))}
                </div>
              </Field>
            </div>
            <div className="flex justify-end border-t border-slate-100 px-5 py-3">
              <Button type="submit" icon={Save} loading={saving} disabled={!dirty}>{t('common.save')}</Button>
            </div>
          </Card>

          <Card>
            <CardHeader title={t('profile.notifications')} icon={Bell} />
            <div className="space-y-4 p-5">
              <Toggle checked={!!user.notifyBrowser} onChange={toggleBrowser} label={t('profile.notifyBrowser')} description={t('profile.notifyBrowserText')} />
              <p className="text-xs text-slate-500">{t('profile.notifyInApp')}</p>
            </div>
          </Card>

          <Card>
            <CardHeader title={t('profile.privacy')} subtitle={t('profile.privacySub')} icon={ShieldCheck} />
            <div className="space-y-4 p-5">
              <Alert color="green" icon={ShieldCheck}>{t('profile.noSensitive')}</Alert>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" icon={Download} onClick={exportData}>{t('profile.export')}</Button>
                <Button variant="secondary" icon={KeyRound} onClick={sendReset}>{t('profile.resetPassword')}</Button>
                <Button variant="ghost" className="text-rose-600 hover:bg-rose-50 hover:text-rose-700" icon={Trash2} onClick={() => setConfirmDelete(true)}>{t('profile.delete')}</Button>
              </div>
            </div>
          </Card>

          {IS_DEMO && (
            <Card>
              <CardHeader title={t('profile.demo')} subtitle={t('profile.demoSub')} icon={FlaskConical} />
              <div className="p-5">
                <Button variant="secondary" icon={RotateCcw} onClick={() => setConfirmReset(true)}>{t('profile.resetDemo')}</Button>
              </div>
            </Card>
          )}
        </div>
      </div>

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title={t('profile.deleteTitle')}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>{t('common.cancel')}</Button>
            <Button variant="danger" icon={Trash2} loading={deleting} disabled={confirmText.trim().toUpperCase() !== 'DELETE'} onClick={removeAccount}>{t('profile.deleteConfirm')}</Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">{t('profile.deleteText')}</p>
        <Field label={t('profile.typeDelete')} className="mt-4">
          <Input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} placeholder="DELETE" autoComplete="off" />
        </Field>
      </Modal>

      <Modal
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title={t('profile.resetDemo')}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmReset(false)}>{t('common.cancel')}</Button>
            <Button variant="danger" icon={RotateCcw} onClick={resetDemo}>{t('profile.resetDemoConfirm')}</Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">{t('profile.resetDemoText')}</p>
      </Modal>
    </div>
  )
}
