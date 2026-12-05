// Demo-mode backend: a tiny document database stored in localStorage.
// It implements the same interface as firebaseDb.js, so the rest of the
// app does not know (or care) which one is in use.
//
// - Data is shared between tabs of the same browser (localStorage + the
//   `storage` event), so you can open two tabs, sign in as two different
//   users and watch the translated chat update live.
// - The signed-in user is kept per tab (sessionStorage).

import { buildSeed, DEMO_LOGIN } from '../seed'

// v3: no sample data, the app starts empty apart from the demo login.
// Bumping the key replaces whatever an older version saved in this browser.
const DB_KEY = 'unityevents:db:v3'
const OLD_DB_KEYS = ['unityevents:db:v1', 'unityevents:db:v2']
const SESSION_KEY = 'unityevents:session'

let state = null
const listeners = new Set()
const authListeners = new Set()

function load() {
  if (state) return state
  try {
    const raw = localStorage.getItem(DB_KEY)
    state = raw ? JSON.parse(raw) : null
  } catch {
    state = null
  }
  if (!state) {
    state = buildSeed()
    persist()
    try {
      OLD_DB_KEYS.forEach((k) => localStorage.removeItem(k))
    } catch {
      /* ignore */
    }
  }
  return state
}

function persist() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(state))
  } catch (e) {
    console.warn('Could not save demo data (storage full?)', e)
  }
}

function notify() {
  listeners.forEach((fn) => fn())
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === DB_KEY) {
      try {
        state = e.newValue ? JSON.parse(e.newValue) : buildSeed()
      } catch {
        /* ignore */
      }
      notify()
    }
  })
}

export function newId(prefix = '') {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

function col(name) {
  const s = load()
  if (!s[name]) s[name] = {}
  return s[name]
}

function matches(doc, where = []) {
  return where.every(([field, op, value]) => {
    const v = field.split('.').reduce((o, k) => (o == null ? o : o[k]), doc)
    switch (op) {
      case '==':
        return v === value
      case '!=':
        return v !== value
      case 'in':
        return value.includes(v)
      case 'array-contains':
        return Array.isArray(v) && v.includes(value)
      case 'array-contains-any':
        return Array.isArray(v) && v.some((x) => value.includes(x))
      case '>=':
        return v >= value
      case '<=':
        return v <= value
      case '>':
        return v > value
      case '<':
        return v < value
      default:
        return true
    }
  })
}

const clone = (o) => (o == null ? o : JSON.parse(JSON.stringify(o)))

export const db = {
  async get(name, id) {
    const d = col(name)[id]
    return d ? clone({ id, ...d }) : null
  },
  async list(name, where = []) {
    return Object.entries(col(name))
      .map(([id, d]) => ({ id, ...d }))
      .filter((d) => matches(d, where))
      .map(clone)
  },
  async add(name, data) {
    const id = newId()
    col(name)[id] = clone(data)
    persist()
    notify()
    return id
  },
  async set(name, id, data, { merge = false } = {}) {
    const c = col(name)
    c[id] = merge ? { ...(c[id] || {}), ...clone(data) } : clone(data)
    persist()
    notify()
  },
  async update(name, id, patch) {
    const c = col(name)
    if (!c[id]) throw new Error(`${name}/${id} not found`)
    const next = { ...c[id] }
    for (const [k, v] of Object.entries(patch)) {
      if (v && typeof v === 'object' && v.__op === 'arrayUnion') {
        next[k] = Array.from(new Set([...(next[k] || []), ...v.values]))
      } else if (v && typeof v === 'object' && v.__op === 'arrayRemove') {
        next[k] = (next[k] || []).filter((x) => !v.values.includes(x))
      } else if (v && typeof v === 'object' && v.__op === 'increment') {
        // support dotted paths like "usage.translated"
        setPath(next, k, (getPath(next, k) || 0) + v.by)
        continue
      } else if (k.includes('.')) {
        setPath(next, k, clone(v))
        continue
      } else {
        next[k] = clone(v)
      }
    }
    c[id] = next
    persist()
    notify()
  },
  async remove(name, id) {
    delete col(name)[id]
    persist()
    notify()
  },
  async batch(ops) {
    // ops: [{ type: 'add'|'set'|'update'|'remove', col, id, data }]
    for (const op of ops) {
      if (op.type === 'add') col(op.col)[op.id || newId()] = clone(op.data)
      else if (op.type === 'set') col(op.col)[op.id] = clone(op.data)
      else if (op.type === 'update') col(op.col)[op.id] = { ...col(op.col)[op.id], ...clone(op.data) }
      else if (op.type === 'remove') delete col(op.col)[op.id]
    }
    persist()
    notify()
  },
  subscribe(name, where, cb) {
    let last = ''
    const run = () => {
      db.list(name, where).then((rows) => {
        const json = JSON.stringify(rows)
        if (json !== last) {
          last = json
          cb(rows)
        }
      })
    }
    listeners.add(run)
    run()
    return () => listeners.delete(run)
  },
  subscribeDoc(name, id, cb) {
    let last = ''
    const run = () => {
      db.get(name, id).then((d) => {
        const json = JSON.stringify(d)
        if (json !== last) {
          last = json
          cb(d)
        }
      })
    }
    listeners.add(run)
    run()
    return () => listeners.delete(run)
  },
  arrayUnion: (...values) => ({ __op: 'arrayUnion', values }),
  arrayRemove: (...values) => ({ __op: 'arrayRemove', values }),
  increment: (by = 1) => ({ __op: 'increment', by }),
}

function getPath(o, path) {
  return path.split('.').reduce((x, k) => (x == null ? x : x[k]), o)
}
function setPath(o, path, value) {
  const keys = path.split('.')
  let cur = o
  keys.slice(0, -1).forEach((k) => {
    cur[k] = cur[k] && typeof cur[k] === 'object' ? { ...cur[k] } : {}
    cur = cur[k]
  })
  cur[keys[keys.length - 1]] = value
}

// ---------- Auth (demo) ----------
async function hash(text) {
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
  } catch {
    return 'plain:' + text
  }
}

function currentSession() {
  try {
    const s = JSON.parse(sessionStorage.getItem(SESSION_KEY))
    // A session for an account that no longer exists (e.g. after the sample data changed) is dropped
    return s && col('_accounts')[s.uid] ? s : null
  } catch {
    return null
  }
}
function setSession(user) {
  if (user) sessionStorage.setItem(SESSION_KEY, JSON.stringify(user))
  else sessionStorage.removeItem(SESSION_KEY)
  authListeners.forEach((fn) => fn(user))
}

export const auth = {
  mode: 'demo',
  onChange(cb) {
    authListeners.add(cb)
    cb(currentSession())
    return () => authListeners.delete(cb)
  },
  async signUp(email, password) {
    const accounts = col('_accounts')
    const key = email.trim().toLowerCase()
    if (Object.values(accounts).some((a) => a.email === key)) {
      throw new Error('auth/email-already-in-use')
    }
    const uid = newId('u_')
    accounts[uid] = { email: key, password: await hash(password) }
    persist()
    const user = { uid, email: key }
    setSession(user)
    return user
  },
  async signIn(email, password) {
    const key = email.trim().toLowerCase()
    const entry = Object.entries(col('_accounts')).find(([, a]) => a.email === key)
    if (!entry) throw new Error('auth/user-not-found')
    const [uid, acc] = entry
    const ok = acc.plain ? acc.plain === password : acc.password === (await hash(password))
    if (!ok) throw new Error('auth/wrong-password')
    const user = { uid, email: key }
    setSession(user)
    return user
  },
  async signInAs(uid) {
    const acc = col('_accounts')[uid]
    if (!acc) throw new Error('auth/user-not-found')
    const user = { uid, email: acc.email }
    setSession(user)
    return user
  },
  async signInWithGoogle() {
    throw new Error('auth/google-demo')
  },
  async signOut() {
    setSession(null)
  },
  async resetPassword(email) {
    const key = email.trim().toLowerCase()
    const exists = Object.values(col('_accounts')).some((a) => a.email === key)
    if (!exists) throw new Error('auth/user-not-found')
    // In demo mode there is no email; the password is reset to the demo password.
    const entry = Object.entries(col('_accounts')).find(([, a]) => a.email === key)
    col('_accounts')[entry[0]].password = await hash(DEMO_LOGIN.password)
    delete col('_accounts')[entry[0]].plain
    persist()
    return { demoPassword: DEMO_LOGIN.password }
  },
  assertRecentLogin() {},
  async deleteAccount() {
    const s = currentSession()
    if (s) {
      delete col('_accounts')[s.uid]
      persist()
    }
    setSession(null)
  },
}

export function resetDemoData() {
  state = buildSeed()
  persist()
  sessionStorage.removeItem(SESSION_KEY)
  notify()
}

export async function seedPasswordHashes() {
  // seed.js stores the demo password in plain text; hash it on first load
  const accounts = col('_accounts')
  let changed = false
  for (const acc of Object.values(accounts)) {
    if (acc.plain) {
      acc.password = await hash(acc.plain)
      delete acc.plain
      changed = true
    }
  }
  if (changed) persist()
}
