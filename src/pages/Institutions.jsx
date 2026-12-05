import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Building2, Search, MapPin } from 'lucide-react'
import { useI18n } from '../i18n'
import { useAuth } from '../context/AuthContext'
import { useCollection } from '../hooks/useData'
import { PageHeader, Card, Input, Select, Badge, InstitutionLogo, EmptyState } from '../components/ui'
import { INSTITUTION_TYPES } from '../lib/constants'

export default function Institutions() {
  const { t } = useI18n()
  const { institution } = useAuth()
  const { data: approved } = useCollection('institutions', [['status', '==', 'approved']])
  // Your own institution is listed too while it waits for an admin, with its status shown.
  // Everyone else only sees it after it is approved.
  const data = useMemo(
    () => (institution && !approved.some((i) => i.id === institution.id) ? [...approved, institution] : approved),
    [approved, institution],
  )
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  // Every institution appears on equal terms: sorted by name, never by size or plan (F1)
  const list = useMemo(
    () =>
      data
        .filter((i) => !type || i.type === type)
        .filter((i) => !q || `${i.name} ${i.district}`.toLowerCase().includes(q.toLowerCase()))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [data, q, type],
  )
  return (
    <div>
      <PageHeader icon={Building2} title={t('dir.title')} subtitle={t('dir.subtitle')} />
      <Card className="mb-6 flex flex-col gap-3 p-4 sm:flex-row">
        <div className="flex-1">
          <Input icon={Search} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('dir.search')} />
        </div>
        <Select value={type} onChange={(e) => setType(e.target.value)} className="sm:w-52" aria-label={t('inst.type')}>
          <option value="">{t('dir.allTypes')}</option>
          {Object.keys(INSTITUTION_TYPES).map((k) => (
            <option key={k} value={k}>{t(`instType.${k}`)}</option>
          ))}
        </Select>
      </Card>
      {list.length === 0 ? (
        <Card><EmptyState icon={Building2} title={t('dir.none')} /></Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((i, idx) => {
            const Icon = INSTITUTION_TYPES[i.type]?.icon || Building2
            return (
              <motion.div key={i.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }} whileHover={{ y: -5 }}>
                <Link to={`/institutions/${i.id}`} className="card group block h-full overflow-hidden">
                  <div className={`relative h-20 bg-gradient-to-br ${i.color}`}>
                    <div className="absolute -right-6 -top-6 size-24 rounded-full bg-white/15" />
                  </div>
                  {/* relative: keeps the logo above the banner instead of half hidden behind it */}
                  <div className="relative -mt-9 px-5 pb-5">
                    <InstitutionLogo inst={i} size="lg" className="ring-4 ring-white" />
                    <p className="mt-3 font-bold text-slate-900 group-hover:text-brand-700">{i.name}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <Badge color="slate" icon={Icon}>{t(`instType.${i.type}`)}</Badge>
                      <span className="flex items-center gap-1"><MapPin className="size-3" /> {i.district}</span>
                      {i.status !== 'approved' && <Badge color="amber">{t(`instStatus.${i.status}`)}</Badge>}
                    </div>
                    <p className="mt-3 line-clamp-2 text-sm text-slate-600">{i.description}</p>
                  </div>
                </Link>
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}
