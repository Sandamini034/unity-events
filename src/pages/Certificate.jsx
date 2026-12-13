import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, Download, Printer, Award, Lock } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useI18n, translateKey } from '../i18n'
import { useDoc } from '../hooks/useData'
import { useInstitutionMap } from '../hooks/useEvents'
import { Button, Card, EmptyState, PageLoader } from '../components/ui'
import { useToast } from '../components/ui/Toast'
import { LogoMark } from '../components/layout/Logo'
import { isPast } from '../lib/api'
import { isEventCoordinator } from '../lib/roles'
import { nodeToPdf } from '../lib/exportPdf'
import { fmtDate } from '../lib/utils'

// The certificate is drawn at A4 landscape size (96 dpi) and scaled to fit the screen,
// so the downloaded PDF always looks the same.
const W = 1123
const H = 794
const LANGS = ['si', 'ta', 'en']

function useFitScale(ref) {
  const [scale, setScale] = useState(1)
  useLayoutEffect(() => {
    if (!ref.current) return
    const ro = new ResizeObserver(([entry]) => setScale(Math.min(1, entry.contentRect.width / W)))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [ref])
  return scale
}

export default function Certificate() {
  const { regId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { t, lang } = useI18n()
  const toast = useToast()
  const { data: reg, loading } = useDoc('registrations', regId)
  const { data: event, loading: evLoading } = useDoc('events', reg?.eventId)
  const { map: instMap } = useInstitutionMap()
  const wrap = useRef(null)
  const node = useRef(null)
  const scale = useFitScale(wrap)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    document.title = `${t('cert.title')} · UnityEvents`
    return () => {
      document.title = 'UnityEvents'
    }
  }, [t])

  if (loading || (reg && evLoading)) return <PageLoader />

  const allowed = reg && event && (reg.userId === user.id || isEventCoordinator(event, user))
  if (!allowed) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <Card><EmptyState icon={Lock} title={t('cert.notFound')} action={<Button variant="secondary" icon={ArrowLeft} onClick={() => navigate(-1)}>{t('common.back')}</Button>} /></Card>
      </div>
    )
  }
  if (!reg.checkInTime || !isPast(event)) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <Card><EmptyState icon={Award} title={t('cert.notYet')} description={t('cert.notYetText')} action={<Button variant="secondary" icon={ArrowLeft} to={`/events/${event.id}`}>{t('cert.toEvent')}</Button>} /></Card>
      </div>
    )
  }

  const organisers = (event.institutionIds || []).map((id) => instMap[id]).filter(Boolean)
  const date = fmtDate(event.startAt, lang, { day: 'numeric', month: 'long', year: 'numeric' })
  const certNo = `UE-${reg.id.slice(-8).toUpperCase()}`
  const safeName = (reg.userName || 'certificate').replace(/[^\w඀-෿஀-௿-]+/g, '_')

  const download = async () => {
    setBusy(true)
    try {
      await nodeToPdf(node.current, `UnityEvents-certificate-${safeName}.pdf`, { orientation: 'landscape' })
    } catch (e) {
      console.error(e)
      toast(t('cert.pdfFailed'), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen bg-mesh print:bg-white">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 print:p-0">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Button variant="ghost" icon={ArrowLeft} onClick={() => navigate(-1)}>{t('common.back')}</Button>
          <div className="flex gap-2">
            <Button variant="secondary" icon={Printer} onClick={() => window.print()}>{t('cert.print')}</Button>
            <Button variant="warm" icon={Download} loading={busy} onClick={download}>{t('cert.download')}</Button>
          </div>
        </div>

        <motion.div ref={wrap} initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.5 }} className="w-full">
          <div style={{ height: H * scale }} className="relative mx-auto overflow-hidden rounded-2xl shadow-2xl print:rounded-none print:shadow-none" >
            <div style={{ width: W, height: H, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
              <div ref={node} style={{ width: W, height: H }} className="relative overflow-hidden bg-white">
                {/* decorative frame */}
                <div className="absolute inset-0 bg-gradient-to-br from-brand-600 via-fuchsia-500 to-orange-400" />
                <div className="absolute inset-[18px] rounded-[28px] bg-white" />
                <div className="absolute inset-[34px] rounded-[20px] border-2 border-dashed border-brand-200" />
                <div className="absolute -left-24 -top-24 size-80 rounded-full bg-fuchsia-100/70" />
                <div className="absolute -bottom-40 -right-32 size-96 rounded-full bg-amber-100/60" />
                <div className="absolute bottom-16 left-24 size-24 rounded-full bg-teal-100/80" />

                <div className="relative flex h-full flex-col items-center px-24 pb-16 pt-16 text-center">
                  <div className="flex items-center gap-3">
                    <LogoMark className="size-12" />
                    <span className="text-2xl font-extrabold tracking-tight text-slate-900">
                      Unity<span className="text-brand-600">Events</span>
                    </span>
                  </div>

                  <p className="mt-8 text-[15px] font-bold uppercase tracking-[0.35em] text-brand-600">{translateKey('en', 'cert.heading')}</p>
                  <div className="mt-2 flex gap-5 text-[17px] font-semibold text-slate-500">
                    <span lang="si">{translateKey('si', 'cert.heading')}</span>
                    <span className="text-slate-300">•</span>
                    <span lang="ta">{translateKey('ta', 'cert.heading')}</span>
                  </div>

                  <p className="mt-8 text-lg text-slate-500">{t('cert.presentedTo')}</p>
                  <p className="mt-2 bg-gradient-to-r from-brand-700 via-fuchsia-600 to-orange-500 bg-clip-text pb-2 text-[54px] font-extrabold leading-tight text-transparent">{reg.userName}</p>
                  <div className="mt-1 h-1 w-40 rounded-full bg-gradient-to-r from-brand-500 to-orange-400" />

                  <p className="mt-6 max-w-3xl text-lg text-slate-600">{t('cert.for')}</p>
                  <p className="mt-1 max-w-3xl text-[28px] font-extrabold text-slate-900">{event.title}</p>
                  <p className="mt-1 text-base font-semibold text-slate-500">{date}{event.venue ? ` · ${event.venue}` : ''}</p>
                  {reg.teamName && <p className="mt-1 text-base text-slate-500">{t('cert.team', { team: reg.teamName })}</p>}

                  <div className="flex-1" />

                  <div className="flex w-full items-end justify-between gap-8">
                    <div className="text-left">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{t('cert.organisedBy')}</p>
                      <div className="mt-2 flex flex-wrap gap-3">
                        {organisers.map((o) => (
                          <div key={o.id} className="flex items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2 ring-1 ring-slate-100">
                            <span className={`flex size-9 items-center justify-center rounded-xl bg-gradient-to-br ${o.color} text-lg`}>{o.logo}</span>
                            <span className="text-sm font-bold text-slate-800">{o.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-center">
                      <div className="flex size-24 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-orange-500 shadow-lg ring-4 ring-amber-100">
                        <Award className="size-12 text-white" />
                      </div>
                    </div>
                    <div className="min-w-[170px] text-right">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{t('cert.number')}</p>
                      <p className="mt-1 font-mono text-sm font-bold text-slate-700">{certNo}</p>
                      <p className="mt-2 text-xs font-bold uppercase tracking-wider text-slate-400">{t('cert.issued')}</p>
                      <p className="mt-1 text-sm font-semibold text-slate-700">{fmtDate(reg.checkInTime, lang)}</p>
                    </div>
                  </div>
                  <p className="mt-6 flex gap-4 text-xs text-slate-400">
                    {LANGS.map((l) => <span key={l} lang={l}>{translateKey(l, 'cert.together')}</span>)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
        <p className="mt-4 text-center text-sm text-slate-500 print:hidden">{t('cert.hint')}</p>
      </div>
    </div>
  )
}
