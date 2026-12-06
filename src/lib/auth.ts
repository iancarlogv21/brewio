import { cookies } from 'next/headers'
import crypto from 'crypto'

export const STAFF_COOKIE = 'brewio_staff'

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
