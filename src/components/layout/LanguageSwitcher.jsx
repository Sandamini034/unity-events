import { useState, useRef, useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Languages, Check } from 'lucide-react'
import { useI18n } from '../../i18n'
import { LANGS, LANG_LABELS, LANG_SHORT } from '../../lib/config'
import { cn } from '../../lib/utils'

export default function LanguageSwitcher({ compact, onChange, className }) {
  const { lang, setLang, t } = useI18n()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const choose = (l) => {
    setLang(l)
    onChange?.(l)
    setOpen(false)
  }

  if (compact === 'pills')
    return (
      <div className={cn('inline-flex rounded-xl bg-slate-100 p-1', className)} role="radiogroup" aria-label={t('common.language')}>
        {LANGS.map((l) => (
          <button
            key={l}
            role="radio"
            aria-checked={lang === l}
            onClick={() => choose(l)}
            className={cn('relative rounded-lg px-3 py-1.5 text-sm font-semibold transition', lang === l ? 'text-brand-700' : 'text-slate-500 hover:text-slate-800')}
          >
            {lang === l && <motion.span layoutId="lang-pill" className="absolute inset-0 rounded-lg bg-white shadow-sm" />}
            <span className="relative">{LANG_LABELS[l]}</span>
          </button>
        ))}
      </div>
    )

  return (
    <div className={cn('relative', className)} ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
        aria-label={t('common.language')}
        aria-expanded={open}
      >
        <Languages className="size-[18px]" />
        <span>{LANG_SHORT[lang]}</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            className="absolute right-0 z-50 mt-2 w-44 overflow-hidden rounded-2xl bg-white p-1.5 shadow-xl ring-1 ring-slate-200"
          >
            {LANGS.map((l) => (
              <button
                key={l}
                onClick={() => choose(l)}
                lang={l}
                className={cn('flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm transition', lang === l ? 'bg-brand-50 font-semibold text-brand-700' : 'text-slate-700 hover:bg-slate-50')}
              >
                {LANG_LABELS[l]}
                {lang === l && <Check className="size-4" />}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
