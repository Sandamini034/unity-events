// Firebase backend: Firebase Authentication + Cloud Firestore.
// Implements the same small interface as localDb.js.

import { initializeApp } from 'firebase/app'
import {
  getAuth,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut as fbSignOut,
  sendPasswordResetEmail,
  deleteUser,
} from 'firebase/auth'
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where as fbWhere,
  writeBatch,
  arrayUnion,
  arrayRemove,
  increment,
} from 'firebase/firestore'
import { firebaseConfig } from '../config'

const app = initializeApp(firebaseConfig)
const fbAuth = getAuth(app)

// Offline cache: check-ins and messages made with a weak signal are kept
// on the device and synced when the connection comes back (F12).
const fs = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
})

const toDoc = (snap) => (snap.exists() ? { id: snap.id, ...snap.data() } : null)

function buildQuery(name, where = []) {
  const ref = collection(fs, name)
  if (!where.length) return ref
  return query(ref, ...where.map(([f, op, v]) => fbWhere(f, op, v)))
}

// Firestore does not accept `undefined` values
function clean(data) {
  if (Array.isArray(data)) return data.map(clean)
  if (data && typeof data === 'object' && data.constructor === Object) {
    const out = {}
    for (const [k, v] of Object.entries(data)) if (v !== undefined) out[k] = clean(v)
    return out
  }
  return data
}

export function newId(prefix = '') {
  return prefix + doc(collection(fs, '_ids')).id
}

export const db = {
  async get(name, id) {
    return toDoc(await getDoc(doc(fs, name, id)))
  },
  async list(name, where = []) {
    const snap = await getDocs(buildQuery(name, where))
    return snap.docs.map(toDoc)
  },
  async add(name, data) {
    const ref = await addDoc(collection(fs, name), clean(data))
    return ref.id
  },
  async set(name, id, data, { merge = false } = {}) {
    await setDoc(doc(fs, name, id), clean(data), { merge })
  },
  async update(name, id, patch) {
    await updateDoc(doc(fs, name, id), clean(patch))
  },
  async remove(name, id) {
    await deleteDoc(doc(fs, name, id))
  },
  async batch(ops) {
    // Firestore batches are limited to 500 writes
    for (let i = 0; i < ops.length; i += 450) {
      const b = writeBatch(fs)
      for (const op of ops.slice(i, i + 450)) {
        const ref = op.id ? doc(fs, op.col, op.id) : doc(collection(fs, op.col))
        if (op.type === 'add' || op.type === 'set') b.set(ref, clean(op.data))
        else if (op.type === 'update') b.update(ref, clean(op.data))
        else if (op.type === 'remove') b.delete(ref)
      }
      await b.commit()
    }
  },
  subscribe(name, where, cb) {
    return onSnapshot(
      buildQuery(name, where),
      (snap) => cb(snap.docs.map(toDoc)),
      (err) => {
        console.error(`subscribe ${name}`, err)
        cb([])
      },
    )
  },
  subscribeDoc(name, id, cb) {
    return onSnapshot(
      doc(fs, name, id),
      (snap) => cb(toDoc(snap)),
      (err) => {
        console.error(`subscribeDoc ${name}/${id}`, err)
        cb(null)
      },
    )
  },
  arrayUnion: (...values) => arrayUnion(...values),
  arrayRemove: (...values) => arrayRemove(...values),
  increment: (by = 1) => increment(by),
}

const mapUser = (u) => (u ? { uid: u.uid, email: u.email, displayName: u.displayName } : null)

export const auth = {
  mode: 'firebase',
  onChange(cb) {
    return onAuthStateChanged(fbAuth, (u) => cb(mapUser(u)))
  },
  async signUp(email, password) {
    const cred = await createUserWithEmailAndPassword(fbAuth, email.trim(), password)
    return mapUser(cred.user)
  },
  async signIn(email, password) {
    const cred = await signInWithEmailAndPassword(fbAuth, email.trim(), password)
    return mapUser(cred.user)
  },
  async signInWithGoogle() {
    const cred = await signInWithPopup(fbAuth, new GoogleAuthProvider())
    return mapUser(cred.user)
  },
  async signOut() {
    await fbSignOut(fbAuth)
  },
  async resetPassword(email) {
    await sendPasswordResetEmail(fbAuth, email.trim())
    return {}
  },
  async deleteAccount() {
    if (fbAuth.currentUser) await deleteUser(fbAuth.currentUser)
  },
}

export function resetDemoData() {}
export async function seedPasswordHashes() {}
