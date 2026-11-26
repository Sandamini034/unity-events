import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import en from './en'
import si from './si'
import ta from './ta'

export const DICTS = { en, si, ta }
const LANG_KEY = 'unityevents:lang'

function interpolate(str, vars) {
  if (!vars) return str
  return str.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`))
}

export function translateKey(lang, key, vars) {
  const str = DICTS[lang]?.[key] ?? DICTS.en[key] ?? key
  return interpolate(str, vars)
}

// The same message in all three languages, e.g. for notifications that each
// reader sees in their own language.
export function tAll(key, vars) {
  return { en: translateKey('en', key, vars), si: translateKey('si', key, vars), ta: translateKey('ta', key, vars) }
}

const I18nContext = createContext(null)

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      return localStorage.getItem(LANG_KEY) || 'en'
    } catch {
      return 'en'
    }
  })

  const setLang = useCallback((l) => {
    setLangState(l)
    try {
      localStorage.setItem(LANG_KEY, l)
    } catch {
      /* ignore */
    }
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const value = useMemo(
    () => ({
      lang,
      setLang,
      t: (key, vars) => translateKey(lang, key, vars),
      // pick the reader's language from a {en, si, ta} object
      tr: (obj) => (obj && typeof obj === 'object' ? obj[lang] || obj.en || Object.values(obj)[0] : obj || ''),
    }),
    [lang, setLang],
  )
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  return useContext(I18nContext)
}
