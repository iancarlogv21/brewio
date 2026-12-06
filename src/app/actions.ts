'use server'

import crypto from 'crypto'
import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { SHOP_TIME, db, tx } from '../lib/db'
import { STAFF_COOKIE, isDemo, pinMatches, requireStaff, staffToken } from '../lib/auth'
import { getLoyalty } from '../lib/orders'
import {
  REDEEM_BEANS,
  REDEEM_VALUE,
  SIZES,
  SUGAR_LEVELS,
  addonsFor,
  beansFor,
  isDrink,
  unitPrice,
  type OrderStatus,
  type PaymentMethod,
  type Product,
} from '../lib/menu'

export interface OrderLineInput {
  productId: string
  quantity: number
  size: string | null
  addons: string[]
  sugar: string | null
  note: string
}

interface PlaceOrderInput {
  lines: OrderLineInput[]
  customerName: string
  customerPhone?: string
  note?: string
}

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string }

function cleanPhone(raw?: string) {
  const digits = (raw ?? '').replace(/\D/g, '')
  if (!digits) return null
  // Normalise PH mobile numbers: +63 9xx → 09xx
  if (digits.startsWith('63') && digits.length === 12) return '0' + digits.slice(2)
  return digits
}

async function createOrder(opts: {
  lines: OrderLineInput[]
  customerName: string | null
  phone: string | null
  note: string | null
  source: 'ONLINE' | 'WALKIN'
  paymentMethod: PaymentMethod
  paid: boolean
  redeem: boolean
}): Promise<Result<{ id: string; orderNo: number }>> {
  const lines = opts.lines.filter((l) => l.quantity > 0)
  if (lines.length === 0) return { ok: false, error: 'Your bag is empty.' }
  if (lines.length > 40) return { ok: false, error: 'Too many items in one order.' }

  return tx(async (t) => {
    const needed = new Map<string, number>()
    const priced: { line: OrderLineInput; product: Product; unit: number }[] = []

    for (const line of lines) {
      const qty = Math.min(Math.max(Math.floor(line.quantity), 1), 50)
      const product = await t.get<Product>('SELECT * FROM Product WHERE id = ?', [line.productId])
      if (!product) return { ok: false as const, error: 'An item in your bag is no longer on the menu.' }
      const drink = isDrink(product.category)
      const size = drink ? (SIZES.some((s) => s.id === line.size) ? line.size : 'Regular') : null
      const sugar = drink ? (SUGAR_LEVELS.includes(line.sugar ?? '') ? line.sugar : '100%') : null
      const allowed = new Set(addonsFor(product.category).map((a) => a.id))
      const addons = [...new Set(line.addons)].filter((a) => allowed.has(a))
      const cleaned = { ...line, quantity: qty, size, sugar, addons, note: line.note.slice(0, 140).trim() }
      priced.push({ line: cleaned, product, unit: unitPrice(product, size, addons) })
      needed.set(product.id, (needed.get(product.id) ?? 0) + qty)
    }

    for (const [id, qty] of needed) {
      const p = priced.find((x) => x.product.id === id)!.product
      if (p.stock < qty) {
        return {
          ok: false as const,
          error: p.stock <= 0 ? `${p.name} just sold out.` : `Only ${p.stock} ${p.name} left.`,
        }
      }
    }

    const subtotal = priced.reduce((s, x) => s + x.unit * x.line.quantity, 0)

    const loyalty = opts.phone
      ? await t.get<{ points: number }>('SELECT points FROM Loyalty WHERE phone = ?', [opts.phone])
      : undefined
    let discount = 0
    if (opts.redeem) {
      if (!loyalty || loyalty.points < REDEEM_BEANS) return { ok: false as const, error: 'Not enough beans to redeem.' }
      discount = Math.min(REDEEM_VALUE, subtotal)
      await t.run('UPDATE Loyalty SET points = points - ? WHERE phone = ?', [REDEEM_BEANS, opts.phone])
    }

    const total = subtotal - discount
    const beans = opts.phone ? beansFor(total) : 0
    const next = await t.get<{ n: number }>(
      `SELECT COALESCE(MAX(orderNo), 0) + 1 AS n FROM "Order"
       WHERE date(createdAt, ${SHOP_TIME}) = date('now', ${SHOP_TIME})`
    )
    const n = Number(next?.n ?? 1)

    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    await t.run(
      `INSERT INTO "Order" (id, orderNo, total, subtotal, discount, customerName, customerPhone, status, source,
        paymentMethod, paid, beansEarned, note, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'NEW', ?, ?, ?, ?, ?, ?, ?)`,
      [id, n, total, subtotal, discount, opts.customerName, opts.phone, opts.source,
        opts.paymentMethod, opts.paid ? 1 : 0, beans, opts.note, now, now]
    )

    for (const { line, product, unit } of priced) {
      await t.run(
        `INSERT INTO OrderItem (id, orderId, productId, quantity, size, addons, name, unitPrice, sugar, note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [crypto.randomUUID(), id, product.id, line.quantity, line.size ?? '', line.addons.join(', ') || null,
          product.name, unit, line.sugar, line.note || null]
      )
    }
    for (const [pid, qty] of needed) {
      await t.run('UPDATE Product SET stock = stock - ? WHERE id = ?', [qty, pid])
    }

    if (opts.phone && beans > 0) {
      if (loyalty) {
        await t.run('UPDATE Loyalty SET points = points + ?, name = COALESCE(?, name) WHERE phone = ?', [
          beans, opts.customerName, opts.phone,
        ])
      } else {
        await t.run('INSERT INTO Loyalty (id, phone, name, points) VALUES (?, ?, ?, ?)', [
          crypto.randomUUID(), opts.phone, opts.customerName ?? 'Brewio Friend', beans,
        ])
      }
    }

    return { ok: true as const, id, orderNo: n }
  })
}

/** Public: a customer placing a pickup order from their phone. Payment happens at the counter. */
export async function placeOnlineOrder(input: PlaceOrderInput): Promise<Result<{ id: string; orderNo: number }>> {
  const name = (input.customerName ?? '').trim().slice(0, 40)
  if (!name) return { ok: false, error: 'Please enter a name for your order.' }
  const phone = cleanPhone(input.customerPhone)
  if (phone && (phone.length < 10 || phone.length > 13)) return { ok: false, error: 'That mobile number looks incomplete.' }
  try {
    const res = await createOrder({
      lines: input.lines,
      customerName: name,
      phone,
      note: (input.note ?? '').trim().slice(0, 200) || null,
      source: 'ONLINE',
      paymentMethod: 'COUNTER',
      paid: false,
      redeem: false,
    })
    if (res.ok) revalidatePath('/')
    return res
  } catch (e) {
    console.error('placeOnlineOrder', e)
    return { ok: false, error: 'We could not place your order. Please try again.' }
  }
}

/** Staff: walk-in order rung up at the register. */
export async function placeWalkInOrder(input: {
  lines: OrderLineInput[]
  customerName?: string
  customerPhone?: string
  paymentMethod: Exclude<PaymentMethod, 'COUNTER'>
  redeem: boolean
}): Promise<Result<{ id: string; orderNo: number }>> {
  await requireStaff()
  if (!['CASH', 'GCASH', 'CARD'].includes(input.paymentMethod)) return { ok: false, error: 'Pick a payment method.' }
  try {
    const res = await createOrder({
      lines: input.lines,
      customerName: (input.customerName ?? '').trim().slice(0, 40) || null,
      phone: cleanPhone(input.customerPhone),
      note: null,
      source: 'WALKIN',
      paymentMethod: input.paymentMethod,
      paid: true,
      redeem: input.redeem,
    })
    if (res.ok) revalidatePath('/')
    return res
  } catch (e) {
    console.error('placeWalkInOrder', e)
    return { ok: false, error: 'Could not save the order.' }
  }
}

const NEXT_ALLOWED: Record<OrderStatus, OrderStatus[]> = {
  NEW: ['PREPARING', 'READY', 'CANCELLED'],
  PREPARING: ['READY', 'NEW', 'CANCELLED'],
  READY: ['CLAIMED', 'PREPARING'],
  CLAIMED: ['READY'],
  CANCELLED: [],
}

export async function updateOrderStatus(
  id: string,
  status: OrderStatus,
  payment?: Exclude<PaymentMethod, 'COUNTER'>
): Promise<Result> {
  await requireStaff()
  return tx(async (t) => {
    const order = await t.get<{ status: OrderStatus; paid: number; customerPhone: string | null; beansEarned: number }>(
      'SELECT status, paid, customerPhone, beansEarned FROM "Order" WHERE id = ?',
      [id]
    )
    if (!order) return { ok: false as const, error: 'Order not found.' }
    if (!NEXT_ALLOWED[order.status]?.includes(status)) {
      return { ok: false as const, error: `Order is already ${order.status.toLowerCase()}.` }
    }
    const now = new Date().toISOString()
    if (status === 'CLAIMED' && !order.paid) {
      await t.run('UPDATE "Order" SET status = ?, paid = 1, paymentMethod = ?, updatedAt = ? WHERE id = ?', [
        status, payment ?? 'CASH', now, id,
      ])
    } else {
      await t.run('UPDATE "Order" SET status = ?, updatedAt = ? WHERE id = ?', [status, now, id])
    }
    if (status === 'CANCELLED') {
      // Put the stock back and undo any loyalty earned.
      const items = await t.all<{ productId: string; quantity: number }>(
        'SELECT productId, quantity FROM OrderItem WHERE orderId = ?',
        [id]
      )
      for (const i of items) await t.run('UPDATE Product SET stock = stock + ? WHERE id = ?', [i.quantity, i.productId])
      if (order.customerPhone && order.beansEarned) {
        await t.run('UPDATE Loyalty SET points = MAX(points - ?, 0) WHERE phone = ?', [order.beansEarned, order.customerPhone])
      }
    }
    return { ok: true as const }
  })
}

export async function lookupLoyalty(phone: string) {
  await requireStaff()
  const p = cleanPhone(phone)
  if (!p) return null
  const row = await getLoyalty(p)
  return row ? { name: row.name, points: row.points } : null
}

export async function setStock(productId: string, stock: number): Promise<Result> {
  await requireStaff()
  const value = Math.max(0, Math.min(9999, Math.floor(stock)))
  await (await db()).run('UPDATE Product SET stock = ? WHERE id = ?', [value, productId])
  revalidatePath('/')
  return { ok: true }
}

/** Demo only: wipe orders and loyalty and restock everything, so portfolio visitors start fresh. */
export async function resetDemo(): Promise<Result> {
  await requireStaff()
  if (!isDemo()) return { ok: false, error: 'Reset is only available in demo mode.' }
  await tx(async (t) => {
    await t.run('DELETE FROM OrderItem')
    await t.run('DELETE FROM "Order"')
    await t.run('DELETE FROM Loyalty')
    await t.run('UPDATE Product SET stock = 50')
  })
  revalidatePath('/')
  return { ok: true }
}

export async function staffLogin(_prev: { error?: string } | undefined, formData: FormData) {
  const pin = String(formData.get('pin') ?? '')
  if (!pinMatches(pin)) return { error: 'Wrong PIN. Try again.' }
  const store = await cookies()
  store.set(STAFF_COOKIE, staffToken(), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 16,
  })
  revalidatePath('/pos')
  return {}
}

export async function staffLogout() {
  const store = await cookies()
  store.delete(STAFF_COOKIE)
  revalidatePath('/pos')
}
