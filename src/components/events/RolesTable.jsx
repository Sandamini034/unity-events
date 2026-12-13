import { Check, X, ShieldCheck } from 'lucide-react'
import { useI18n } from '../../i18n'
import { Card, CardHeader } from '../ui'

// Who can do what for an event. Matches lib/roles.js and firestore.rules.
// Columns: admin of an organising institution, event coordinator, participant.
const ALL_ROWS = [
  ['perm.create', 'yes', 'no', 'no'],
  ['perm.edit', 'yes', 'yes', 'no'],
  ['perm.roles', 'yes', 'yes', 'no'],
  ['perm.approve', 'yes', 'yes', 'no'],
  ['perm.teams', 'yes', 'yes', 'no'],
  ['perm.announce', 'yes', 'yes', 'no'],
  ['perm.tasks', 'yes', 'yes', 'no'],
  ['task.perm.seeAll', 'yes', 'yes', 'no'],
  ['task.perm.update', 'yes', 'yes', 'yes'],
  ['perm.invite', 'lead', 'lead', 'no'],
]
export const TASK_ROWS = ['perm.tasks', 'task.perm.seeAll', 'task.perm.update']

export default function RolesTable({ rows, note = true }) {
  const { t } = useI18n()
  const list = rows ? ALL_ROWS.filter(([k]) => rows.includes(k)) : ALL_ROWS
  const cell = (v) =>
    v === 'yes' ? <Check className="mx-auto size-4 text-emerald-600" aria-label={t('common.yes')} />
      : v === 'lead' ? <span className="text-[11px] font-semibold text-amber-700">{t('plan.lead')}</span>
      : <X className="mx-auto size-4 text-slate-300" aria-label={t('common.no')} />
  return (
    <Card>
      <CardHeader title={t('plan.permissions')} icon={ShieldCheck} />
      <div className="p-4 text-sm">
        {/* Fixed columns so long Sinhala/Tamil headings wrap instead of pushing the table out of the card */}
        <table className="w-full table-fixed">
          <thead>
            <tr className="text-left text-[10px] leading-snug text-slate-400">
              <th className="w-[37%] pb-2 font-semibold">{t('plan.action')}</th>
              <th className="px-0.5 pb-2 text-center font-semibold hyphens-auto [overflow-wrap:anywhere]">{t('role.orgAdmin')}</th>
              <th className="px-0.5 pb-2 text-center font-semibold hyphens-auto [overflow-wrap:anywhere]">{t('eventRole.coordinator')}</th>
              <th className="px-0.5 pb-2 text-center font-semibold hyphens-auto [overflow-wrap:anywhere]">{t('eventRole.participant')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map(([k, a, b, c]) => (
              <tr key={k}>
                <td className="py-2 pr-2 text-slate-700 hyphens-auto break-words">{t(k)}</td>
                <td className="py-2 text-center">{cell(a)}</td>
                <td className="py-2 text-center">{cell(b)}</td>
                <td className="py-2 text-center">{cell(c)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {note && <p className="mt-3 text-xs text-slate-500">{t('roles.tableNote')}</p>}
      </div>
    </Card>
  )
}
