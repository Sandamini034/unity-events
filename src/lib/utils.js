import { LANG_LOCALES } from './config'

export function cn(...parts) {
  return parts.filter(Boolean).join(' ')
}

export const DAY = 24 * 60 * 60 * 1000

export function fmtDate(ts, lang = 'en', opts = {}) {
  if (!ts) return ''
  try {
    return new Intl.DateTimeFormat(LANG_LOCALES[lang] || 'en-LK', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      ...opts,
    }).format(new Date(ts))
  } catch {
    return new Date(ts).toLocaleDateString()
  }
}

export function fmtTime(ts, lang = 'en') {
  if (!ts) return ''
  try {
    return new Intl.DateTimeFormat(LANG_LOCALES[lang] || 'en-LK', {
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(ts))
  } catch {
    return new Date(ts).toLocaleTimeString()
  }
}

export function fmtDateTime(ts, lang = 'en') {
  return `${fmtDate(ts, lang, { weekday: 'short' })} · ${fmtTime(ts, lang)}`
}

export function fmtNumber(n, lang = 'en') {
  try {
    return new Intl.NumberFormat(LANG_LOCALES[lang] || 'en-LK').format(n || 0)
  } catch {
    return String(n || 0)
  }
}

export function timeAgo(ts, lang = 'en') {
  const diff = (ts - Date.now()) / 1000
  const units = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ]
  try {
    const rtf = new Intl.RelativeTimeFormat(LANG_LOCALES[lang] || 'en-LK', { numeric: 'auto' })
    for (const [u, s] of units) {
      if (Math.abs(diff) >= s) return rtf.format(Math.round(diff / s), u)
    }
    return rtf.format(Math.round(diff), 'second')
  } catch {
    return fmtDate(ts, lang)
  }
}

// value for <input type="datetime-local">
export function toLocalInput(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
export function fromLocalInput(v) {
  return v ? new Date(v).getTime() : null
}

export function initials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
}

// Deterministic colour for avatars, based on a string
const PALETTE = [
  'from-violet-500 to-fuchsia-500',
  'from-orange-400 to-pink-500',
  'from-teal-400 to-cyan-500',
  'from-sky-500 to-indigo-500',
  'from-amber-400 to-orange-500',
  'from-emerald-400 to-teal-500',
  'from-rose-400 to-red-500',
  'from-indigo-500 to-purple-600',
]
export function colorFor(str = '') {
  let h = 0
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0
  return PALETTE[h % PALETTE.length]
}

export function monthKey(ts = Date.now()) {
  const d = new Date(ts)
  return `m${d.getFullYear()}_${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function randomCode(len = 6) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = ''
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)]
  return out
}

export function downloadFile(filename, content, type = 'text/plain') {
  const blob = content instanceof Blob ? content : new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function toCSV(rows) {
  if (!rows.length) return ''
  const headers = Object.keys(rows[0])
  const esc = (v) => {
    const s = v == null ? '' : String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  // BOM so Excel opens Sinhala/Tamil text correctly
  return '﻿' + [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n')
}

// Resize an image file in the browser and return a compressed data URL.
// Keeps uploads small for slow mobile data and the database (F18).
export function resizeImage(file, maxW = 1200, maxH = 800, quality = 0.75) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const ratio = Math.min(maxW / img.width, maxH / img.height, 1)
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * ratio)
        canvas.height = Math.round(img.height * ratio)
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.onerror = reject
      img.src = reader.result
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

export function groupBy(arr, fn) {
  return arr.reduce((acc, x) => {
    const k = typeof fn === 'function' ? fn(x) : x[fn]
    ;(acc[k] ||= []).push(x)
    return acc
  }, {})
}

export function uniq(arr) {
  return Array.from(new Set(arr))
}
