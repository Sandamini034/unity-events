import { useState } from 'react'
import { motion } from 'framer-motion'
import { Medal, Plus, Trash2, Save, ImagePlus, Images, Award, X } from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import { useI18n } from '../../../i18n'
import { useToast } from '../../../components/ui/Toast'
import { useCollection } from '../../../hooks/useData'
import { db } from '../../../lib/db'
import { Card, CardHeader, Button, Input, EmptyState, Modal } from '../../../components/ui'
import { isPast } from '../../../lib/api'
import { resizeImage, cn } from '../../../lib/utils'

const PODIUM = [
  { h: 'h-36', color: 'from-amber-300 to-yellow-500', medal: '🥇', order: 'order-2' },
  { h: 'h-28', color: 'from-slate-200 to-slate-400', medal: '🥈', order: 'order-1' },
  { h: 'h-20', color: 'from-orange-300 to-orange-500', medal: '🥉', order: 'order-3' },
]

export default function ResultsTab({ event, coordinator, myReg }) {
  const { user } = useAuth()
  const { t } = useI18n()
  const toast = useToast()
  const { data: photos } = useCollection('photos', [['eventId', '==', event.id]], { enabled: !!user, sort: (a, b) => b.createdAt - a.createdAt })
  const [editing, setEditing] = useState(false)
  const [rows, setRows] = useState(event.results || [])
  const [viewer, setViewer] = useState(null)
  const results = (event.results || []).slice().sort((a, b) => a.position - b.position)
  const podium = results.slice(0, 3)

  const save = async () => {
    await db.update('events', event.id, { results: rows.filter((r) => r.name?.trim()).map((r, i) => ({ ...r, position: Number(r.position) || i + 1 })) })
    setEditing(false)
    toast(t('res.saved'))
  }
  const upload = async (files) => {
    for (const f of Array.from(files || []).slice(0, 6)) {
      const dataUrl = await resizeImage(f, 900, 900, 0.7)
      await db.add('photos', { eventId: event.id, dataUrl, uploadedBy: user.id, createdAt: Date.now() })
    }
    toast(t('res.photosAdded'))
  }

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden">
        <CardHeader
          title={t('res.title')}
          subtitle={t('res.subtitle')}
          icon={Medal}
          action={coordinator && !editing && <Button size="sm" variant="secondary" onClick={() => { setRows(event.results?.length ? event.results : [{ position: 1, name: '', note: '' }]); setEditing(true) }}>{t('common.edit')}</Button>}
        />
        {editing ? (
          <div className="space-y-2 p-5">
            {rows.map((r, i) => (
              <div key={i} className="flex gap-2">
                <Input type="number" min="1" value={r.position} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, position: e.target.value } : x)))} className="w-20" aria-label={t('res.position')} />
                <Input value={r.name} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} placeholder={t('res.namePh')} className="flex-1" />
                <Input value={r.note} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)))} placeholder={t('res.notePh')} className="w-40" />
                <button onClick={() => setRows(rows.filter((_, j) => j !== i))} className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label={t('common.remove')}>
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
            <div className="flex justify-between pt-2">
              <Button size="sm" variant="secondary" icon={Plus} onClick={() => setRows([...rows, { position: rows.length + 1, name: '', note: '' }])}>{t('common.add')}</Button>
              <div className="flex gap-2">
                <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>{t('common.cancel')}</Button>
                <Button size="sm" icon={Save} onClick={save}>{t('res.publish')}</Button>
              </div>
            </div>
          </div>
        ) : results.length === 0 ? (
          <EmptyState icon={Medal} title={t('res.none')} description={isPast(event) ? t('res.noneSoon') : t('res.noneText')} />
        ) : (
          <div className="p-6">
            <div className="mx-auto flex max-w-lg items-end justify-center gap-3">
              {podium.map((r, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 * (2 - i), type: 'spring', stiffness: 200 }} className={cn('flex flex-1 flex-col items-center', PODIUM[i].order)}>
                  <span className="text-4xl">{PODIUM[i].medal}</span>
                  <p className="mt-1 text-center text-sm font-bold text-slate-800">{r.name}</p>
                  <p className="mb-2 text-xs text-slate-500">{r.note}</p>
                  <div className={`flex w-full items-start justify-center rounded-t-2xl bg-gradient-to-b ${PODIUM[i].color} ${PODIUM[i].h} pt-3 text-2xl font-extrabold text-white shadow-inner`}>{r.position}</div>
                </motion.div>
              ))}
            </div>
            {results.length > 3 && (
              <ol className="mx-auto mt-6 max-w-lg divide-y divide-slate-100">
                {results.slice(3).map((r, i) => (
                  <li key={i} className="flex items-center gap-3 py-2 text-sm">
                    <span className="w-6 font-bold text-slate-400">{r.position}</span>
                    <span className="flex-1 font-semibold text-slate-700">{r.name}</span>
                    <span className="text-slate-500">{r.note}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </Card>

      {myReg?.checkInTime && isPast(event) && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="flex flex-col items-center gap-4 bg-gradient-to-r from-amber-50 to-orange-50 p-5 sm:flex-row">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg">
              <Award className="size-7" />
            </div>
            <div className="flex-1 text-center sm:text-left">
              <p className="font-bold text-slate-900">{t('res.certTitle')}</p>
              <p className="text-sm text-slate-600">{t('res.certText')}</p>
            </div>
            <Button variant="warm" icon={Award} to={`/certificate/${myReg.id}`}>{t('res.getCert')}</Button>
          </Card>
        </motion.div>
      )}

      {user && (
        <Card>
          <CardHeader
            title={t('res.photos')}
            subtitle={t('res.photosSub')}
            icon={Images}
            action={
              coordinator && (
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-brand-50 px-3 py-1.5 text-sm font-semibold text-brand-700 hover:bg-brand-100">
                  <ImagePlus className="size-4" /> {t('res.addPhotos')}
                  <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => upload(e.target.files)} />
                </label>
              )
            }
          />
          {photos.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-500">{t('res.noPhotos')}</p>
          ) : (
            <div className="grid grid-cols-2 gap-2 p-4 sm:grid-cols-3 lg:grid-cols-4">
              {photos.map((p, i) => (
                <motion.button key={p.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.04 }} onClick={() => setViewer(p)} className="group relative aspect-square overflow-hidden rounded-xl">
                  <img src={p.dataUrl} alt="" className="size-full object-cover transition duration-500 group-hover:scale-110" loading="lazy" />
                  {coordinator && (
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation()
                        db.remove('photos', p.id)
                      }}
                      className="absolute right-1.5 top-1.5 rounded-lg bg-black/50 p-1 text-white opacity-0 transition group-hover:opacity-100"
                      aria-label={t('common.delete')}
                    >
                      <X className="size-4" />
                    </span>
                  )}
                </motion.button>
              ))}
            </div>
          )}
        </Card>
      )}
      <Modal open={!!viewer} onClose={() => setViewer(null)} title={event.title} size="xl">
        {viewer && <img src={viewer.dataUrl} alt="" className="mx-auto max-h-[70vh] rounded-xl" />}
      </Modal>
    </div>
  )
}
