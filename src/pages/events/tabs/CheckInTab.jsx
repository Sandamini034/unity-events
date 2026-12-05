import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Camera, CameraOff, Search, CheckCircle2, AlertTriangle, XCircle, Undo2, WifiOff, ScanLine, BarChart3 } from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import { useI18n } from '../../../i18n'
import { useOnline } from '../../../hooks/useData'
import { Card, CardHeader, Button, Input, Avatar, Badge, ProgressBar, Alert, InstitutionLogo } from '../../../components/ui'
import { checkIn, undoCheckIn } from '../../../lib/api'
import { fmtTime, cn } from '../../../lib/utils'

function Scanner({ onScan }) {
  const { t } = useI18n()
  const [error, setError] = useState('')
  const cb = useRef(onScan)
  cb.current = onScan
  useEffect(() => {
    let qr
    let running = false
    let cancelled = false
    import('html5-qrcode').then(({ Html5Qrcode }) => {
      if (cancelled) return
      qr = new Html5Qrcode('qr-reader', { verbose: false })
      qr.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 230, height: 230 } }, (text) => cb.current(text), () => {})
        .then(() => {
          running = true
          if (cancelled) qr.stop().catch(() => {})
        })
        .catch(() => setError(t('checkin.cameraError')))
    })
    return () => {
      cancelled = true
      if (qr && running) qr.stop().then(() => qr.clear()).catch(() => {})
    }
  }, [t])
  return (
    <div className="relative overflow-hidden rounded-2xl bg-slate-900">
      <div id="qr-reader" className="aspect-square w-full [&_video]:!h-full [&_video]:!w-full [&_video]:object-cover" />
      {!error && (
        <motion.div className="pointer-events-none absolute inset-x-10 h-0.5 bg-gradient-to-r from-transparent via-fuchsia-400 to-transparent shadow-[0_0_12px_#e879f9]" animate={{ top: ['20%', '78%', '20%'] }} transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }} />
      )}
      {error && <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-white/80">{error}</p>}
    </div>
  )
}

export default function CheckInTab({ event, regs, instMap }) {
  const { user } = useAuth()
  const { t, lang } = useI18n()
  const online = useOnline()
  const [camera, setCamera] = useState(false)
  const [result, setResult] = useState(null) // {kind, reg}
  const [q, setQ] = useState('')
  const lastScan = useRef({ code: '', at: 0 })

  const approved = regs.filter((r) => r.status === 'approved')
  const checked = approved.filter((r) => r.checkInTime)

  const handleCode = async (code) => {
    const now = Date.now()
    if (lastScan.current.code === code && now - lastScan.current.at < 3000) return
    lastScan.current = { code, at: now }
    const id = code.trim().replace(/^UE-/, '')
    const reg = regs.find((r) => r.id === id || r.qr === code.trim())
    if (!reg) return setResult({ kind: 'invalid' })
    if (reg.status !== 'approved') return setResult({ kind: 'notApproved', reg })
    if (reg.checkInTime) return setResult({ kind: 'already', reg })
    await checkIn(reg, user)
    if (navigator.vibrate) navigator.vibrate(80)
    setResult({ kind: 'ok', reg })
  }

  const byInst = useMemo(() => {
    const map = {}
    for (const r of approved) {
      map[r.institutionId] ||= { total: 0, in: 0 }
      map[r.institutionId].total++
      if (r.checkInTime) map[r.institutionId].in++
    }
    return Object.entries(map)
  }, [approved])

  const filtered = approved.filter((r) => !q || r.userName?.toLowerCase().includes(q.toLowerCase())).sort((a, b) => (a.checkInTime ? 1 : 0) - (b.checkInTime ? 1 : 0) || a.userName.localeCompare(b.userName))

  const RESULT = {
    ok: { icon: CheckCircle2, cls: 'from-emerald-500 to-teal-500', title: t('checkin.ok') },
    already: { icon: AlertTriangle, cls: 'from-amber-400 to-orange-500', title: t('checkin.already') },
    notApproved: { icon: XCircle, cls: 'from-rose-500 to-red-500', title: t('checkin.notApproved') },
    invalid: { icon: XCircle, cls: 'from-rose-500 to-red-500', title: t('checkin.invalid') },
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[400px_1fr]">
      <div className="space-y-4">
        <Card className="overflow-hidden">
          <CardHeader title={t('checkin.scanner')} subtitle={t('checkin.scannerSub')} icon={ScanLine} />
          <div className="p-4">
            {camera ? <Scanner onScan={handleCode} /> : (
              <div className="flex aspect-square flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 text-center text-white">
                <Camera className="mb-3 size-10 text-fuchsia-300" />
                <p className="px-8 text-sm text-white/80">{t('checkin.cameraHint')}</p>
              </div>
            )}
            <Button className="mt-4 w-full" variant={camera ? 'secondary' : 'primary'} icon={camera ? CameraOff : Camera} onClick={() => setCamera((c) => !c)}>
              {camera ? t('checkin.stop') : t('checkin.start')}
            </Button>
          </div>
          <AnimatePresence mode="wait">
            {result && (
              <motion.div key={(result.reg?.id || '') + result.kind + lastScan.current.at} initial={{ opacity: 0, y: 12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} className="mx-4 mb-4">
                <div className={`flex items-center gap-3 rounded-2xl bg-gradient-to-r ${RESULT[result.kind].cls} p-4 text-white shadow-lg`}>
                  {(() => {
                    const Icon = RESULT[result.kind].icon
                    return <Icon className="size-8 shrink-0" />
                  })()}
                  <div className="min-w-0">
                    <p className="font-extrabold">{RESULT[result.kind].title}</p>
                    {result.reg && <p className="truncate text-sm text-white/90">{result.reg.userName} · {instMap[result.reg.institutionId]?.name}</p>}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Card>
        {!online && <Alert color="amber" icon={WifiOff}>{t('checkin.offline')}</Alert>}

        <Card>
          <CardHeader title={t('checkin.report')} icon={BarChart3} />
          <div className="space-y-4 p-5">
            <div>
              <div className="mb-1.5 flex justify-between text-sm">
                <span className="font-semibold text-slate-700">{t('checkin.total')}</span>
                <span className="font-bold text-slate-900">{checked.length} / {approved.length}</span>
              </div>
              <ProgressBar value={checked.length} max={approved.length || 1} color="from-emerald-400 to-teal-500" label={t('checkin.total')} />
            </div>
            {byInst.map(([iid, v]) => (
              <div key={iid}>
                <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                  <span className="flex min-w-0 items-center gap-2 font-medium text-slate-600">
                    <InstitutionLogo inst={instMap[iid]} size="sm" className="!size-6 !rounded-md !text-xs" />
                    <span className="truncate">{instMap[iid]?.name}</span>
                  </span>
                  <span className="shrink-0 font-semibold text-slate-800">{v.in} / {v.total}</span>
                </div>
                <ProgressBar value={v.in} max={v.total} color={instMap[iid]?.color} label={instMap[iid]?.name} />
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <CardHeader title={t('checkin.manual')} subtitle={t('checkin.manualSub')} />
        <div className="border-b border-slate-100 p-4">
          <Input icon={Search} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('part.search')} />
        </div>
        <ul className="scrollbar-thin max-h-[640px] divide-y divide-slate-100 overflow-y-auto">
          {filtered.map((r) => (
            <motion.li layout key={r.id} className={cn('flex items-center gap-3 px-4 py-3', r.checkInTime && 'bg-emerald-50/40')}>
              <Avatar name={r.userName} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-800">{r.userName}</p>
                <p className="truncate text-xs text-slate-500">{instMap[r.institutionId]?.name}</p>
              </div>
              {r.checkInTime ? (
                <>
                  <Badge color="green" icon={CheckCircle2}>{fmtTime(r.checkInTime, lang)}</Badge>
                  <button onClick={() => undoCheckIn(r)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label={t('checkin.undo')} title={t('checkin.undo')}>
                    <Undo2 className="size-4" />
                  </button>
                </>
              ) : (
                <Button size="xs" variant="success" onClick={() => checkIn(r, user)}>{t('checkin.checkIn')}</Button>
              )}
            </motion.li>
          ))}
          {filtered.length === 0 && <li className="p-8 text-center text-sm text-slate-500">{t('part.none')}</li>}
        </ul>
      </Card>
    </div>
  )
}
