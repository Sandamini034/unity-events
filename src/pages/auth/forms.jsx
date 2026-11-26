import { Field, Input, Select, Textarea, Checkbox } from '../../components/ui'
import LanguageSwitcher from '../../components/layout/LanguageSwitcher'
import { useI18n } from '../../i18n'
import { DISTRICTS, INSTITUTION_TYPES, LOGO_COLORS, LOGO_EMOJIS } from '../../lib/constants'
import { cn } from '../../lib/utils'
import { ShieldCheck } from 'lucide-react'

export function ProfileFields({ form, set }) {
  const { t } = useI18n()
  return (
    <div className="space-y-4">
      <Field label={t('auth.name')} required>
        <Input required value={form.name} onChange={(e) => set('name', e.target.value)} placeholder={t('auth.namePh')} autoComplete="name" />
      </Field>
      <Field label={t('auth.prefLang')} hint={t('auth.prefLangHint')}>
        <LanguageSwitcher compact="pills" onChange={(l) => set('preferredLanguage', l)} />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label={t('auth.grade')} hint={t('common.optional')}>
          <Input value={form.grade} onChange={(e) => set('grade', e.target.value)} placeholder={t('auth.gradePh')} />
        </Field>
        <Field label={t('auth.inviteCode')} hint={t('auth.inviteHint')}>
          <Input value={form.inviteCode} onChange={(e) => set('inviteCode', e.target.value.toUpperCase())} placeholder="GALLE1" className="font-mono tracking-widest" />
        </Field>
      </div>
      <Checkbox checked={form.under18} onChange={(v) => set('under18', v)} label={t('auth.under18')} />
    </div>
  )
}

export function ConsentBox({ checked, onChange }) {
  const { t } = useI18n()
  return (
    <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
      <p className="mb-2 flex items-center gap-1.5 text-sm font-bold text-slate-800">
        <ShieldCheck className="size-4 text-emerald-600" /> {t('auth.privacyTitle')}
      </p>
      <p className="mb-3 text-xs text-slate-600">{t('auth.privacyText')}</p>
      <Checkbox checked={checked} onChange={onChange} label={t('auth.consent')} />
    </div>
  )
}

export function InstitutionFields({ form, set }) {
  const { t } = useI18n()
  return (
    <div className="space-y-4">
      <Field label={t('inst.name')} required>
        <Input required value={form.instName} onChange={(e) => set('instName', e.target.value)} placeholder={t('inst.namePh')} />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label={t('inst.type')} required>
          <Select value={form.instType} onChange={(e) => set('instType', e.target.value)}>
            {Object.keys(INSTITUTION_TYPES).map((k) => (
              <option key={k} value={k}>{t(`instType.${k}`)}</option>
            ))}
          </Select>
        </Field>
        <Field label={t('inst.district')} required>
          <Select value={form.instDistrict} onChange={(e) => set('instDistrict', e.target.value)}>
            {DISTRICTS.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label={t('inst.description')} hint={t('common.optional')}>
        <Textarea rows={3} value={form.instDescription} onChange={(e) => set('instDescription', e.target.value)} />
      </Field>
      <LogoPicker form={form} set={set} />
    </div>
  )
}

export function LogoPicker({ form, set, emojiKey = 'instLogo', colorKey = 'instColor' }) {
  const { t } = useI18n()
  return (
    <Field label={t('inst.logo')}>
      <div className="flex flex-wrap gap-1.5">
        {LOGO_EMOJIS.map((e) => (
          <button
            type="button"
            key={e}
            onClick={() => set(emojiKey, e)}
            className={cn('flex size-10 items-center justify-center rounded-xl text-xl transition', form[emojiKey] === e ? 'bg-brand-100 ring-2 ring-brand-500' : 'bg-slate-50 hover:bg-slate-100')}
          >
            {e}
          </button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {LOGO_COLORS.map((c) => (
          <button
            type="button"
            key={c}
            aria-label={c}
            onClick={() => set(colorKey, c)}
            className={cn('size-8 rounded-full bg-gradient-to-br transition', c, form[colorKey] === c ? 'ring-2 ring-slate-900 ring-offset-2' : 'hover:scale-110')}
          />
        ))}
      </div>
    </Field>
  )
}
