import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getFirestore, type Firestore } from 'firebase-admin/firestore'

const raw = process.env.FIREBASE_SERVICE_ACCOUNT
export const durable = Boolean(raw)
let cached: Firestore | null = null

/** Firestore through the Admin SDK (server only); null when no credentials are configured. */
export function db(): Firestore | null {
  if (!raw) return null
  if (cached) return cached
  try {
    const app = getApps()[0] ?? initializeApp({ credential: cert(JSON.parse(raw)) })
    cached = getFirestore(app)
    cached.settings({ ignoreUndefinedProperties: true })
    return cached
  } catch {
    return null
  }
}
