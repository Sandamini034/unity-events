// Picks the backend: Firebase when keys are configured, otherwise demo mode.
import { IS_DEMO } from '../config'
import * as local from './localDb'

let backend = local

if (!IS_DEMO) {
  // Top-level await keeps the Firebase SDK out of the demo bundle path
  backend = await import('./firebaseDb')
}

export const db = backend.db
export const auth = backend.auth
export const newId = backend.newId
export const resetDemoData = backend.resetDemoData
export const seedPasswordHashes = backend.seedPasswordHashes
