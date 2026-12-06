import { cookies } from 'next/headers'
import crypto from 'crypto'

export const STAFF_COOKIE = 'brewio_staff'

export function isDemo() {
  return process.env.DEMO_MODE === 'true'
}

/** The PIN shown on the login screen in demo mode, so portfolio visitors can try the POS. */
export function demoPin() {
  return isDemo() ? staffPin() : null
}

function staffPin() {
  return process.env.STAFF_PIN || '1234'
}

export function staffToken() {
  const secret = process.env.STAFF_SECRET || 'brewio-local-secret'
  return crypto.createHmac('sha256', secret).update(staffPin()).digest('hex')
}

export function pinMatches(pin: string) {
  const a = Buffer.from(pin)
  const b = Buffer.from(staffPin())
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

export async function isStaff() {
  const store = await cookies()
  return store.get(STAFF_COOKIE)?.value === staffToken()
}

export async function requireStaff() {
  if (!(await isStaff())) throw new Error('Unauthorized')
}
