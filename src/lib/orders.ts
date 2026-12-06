import 'server-only'
import { db } from './db'
import { parseDbDate, type OrderView, type OrderItemView, type Product } from './menu'

interface OrderRow {
  id: string
  orderNo: number | null
  customerName: string | null
  customerPhone: string | null
  status: string
  source: string
  paymentMethod: string
  paid: number
  subtotal: number | null
  discount: number
  total: number
  beansEarned: number
  note: string | null
  createdAt: string
  updatedAt: string | null
}

interface ItemRow {
  id: string
  orderId: string
  productName: string | null
  name: string | null
  quantity: number
  size: string | null
  addons: string | null
  sugar: string | null
  note: string | null
  unitPrice: number | null
  productPrice: number | null
}

export function getProducts(): (Product & { sold: number })[] {
  const rows = db
    .prepare(
      `SELECT p.*, COALESCE((SELECT SUM(oi.quantity) FROM OrderItem oi WHERE oi.productId = p.id), 0) AS sold
       FROM Product p ORDER BY CAST(p.id AS INTEGER), p.name`
    )
    .all() as (Product & { sold: number })[]
  return rows.map((p) => ({
    id: String(p.id),
    name: String(p.name),
    price: Number(p.price),
    category: String(p.category),
    stock: Number(p.stock),
    image: p.image ? String(p.image) : null,
    sold: Number(p.sold),
  }))
}

function toView(o: OrderRow, items: ItemRow[]): OrderView {
  return {
    id: o.id,
    orderNo: o.orderNo ?? 0,
    customerName: o.customerName,
    customerPhone: o.customerPhone,
    status: o.status as OrderView['status'],
    source: o.source as OrderView['source'],
    paymentMethod: o.paymentMethod as OrderView['paymentMethod'],
    paid: !!o.paid,
    subtotal: o.subtotal ?? o.total,
    discount: o.discount ?? 0,
    total: o.total,
    beansEarned: o.beansEarned ?? 0,
    note: o.note,
    createdAt: parseDbDate(o.createdAt).toISOString(),
    updatedAt: o.updatedAt,
    items: items.map(
      (i): OrderItemView => ({
        id: i.id,
        name: i.name ?? i.productName ?? 'Item',
        quantity: i.quantity,
        size: i.size,
        addons: i.addons,
        sugar: i.sugar,
        note: i.note,
        unitPrice: i.unitPrice ?? i.productPrice ?? 0,
      })
    ),
  }
}

function loadItems(orderIds: string[]) {
  if (orderIds.length === 0) return new Map<string, ItemRow[]>()
  const placeholders = orderIds.map(() => '?').join(',')
  const rows = db
    .prepare(
      `SELECT oi.*, p.name AS productName, p.price AS productPrice
       FROM OrderItem oi LEFT JOIN Product p ON p.id = oi.productId
       WHERE oi.orderId IN (${placeholders}) ORDER BY oi.rowid`
    )
    .all(...orderIds) as ItemRow[]
  const map = new Map<string, ItemRow[]>()
  for (const r of rows) {
    const list = map.get(r.orderId) ?? []
    list.push(r)
    map.set(r.orderId, list)
  }
  return map
}

export function getOrder(id: string): OrderView | null {
  const row = db.prepare('SELECT * FROM "Order" WHERE id = ?').get(id) as OrderRow | undefined
  if (!row) return null
  return toView(row, loadItems([id]).get(id) ?? [])
}

export function getLoyalty(phone: string) {
  return db.prepare('SELECT name, points FROM Loyalty WHERE phone = ?').get(phone) as
    | { name: string | null; points: number }
    | undefined
}

/** Active orders plus the most recently claimed/cancelled ones, for the barista queue. */
export function getQueue(): OrderView[] {
  const active = db
    .prepare(
      `SELECT * FROM "Order" WHERE status IN ('NEW','PREPARING','READY') ORDER BY createdAt ASC`
    )
    .all() as OrderRow[]
  const done = db
    .prepare(
      `SELECT * FROM "Order" WHERE status IN ('CLAIMED','CANCELLED')
         AND createdAt >= datetime('now','-18 hours') AND orderNo IS NOT NULL
       ORDER BY COALESCE(updatedAt, createdAt) DESC LIMIT 15`
    )
    .all() as OrderRow[]
  const rows = [...active, ...done]
  const items = loadItems(rows.map((r) => r.id))
  return rows.map((r) => toView(r, items.get(r.id) ?? []))
}

export function getTodayStats() {
  const today = `date(createdAt, 'localtime') = date('now', 'localtime') AND status != 'CANCELLED'`
  const totals = db
    .prepare(
      `SELECT COUNT(*) AS orders, COALESCE(SUM(total),0) AS sales, COALESCE(SUM(discount),0) AS discounts,
              COALESCE(SUM(CASE WHEN source='ONLINE' THEN 1 ELSE 0 END),0) AS online,
              COALESCE(SUM(CASE WHEN paid=0 THEN total ELSE 0 END),0) AS unpaid
       FROM "Order" WHERE ${today}`
    )
    .get() as { orders: number; sales: number; discounts: number; online: number; unpaid: number }

  const top = db
    .prepare(
      `SELECT COALESCE(oi.name, p.name) AS name, SUM(oi.quantity) AS qty,
              SUM(oi.quantity * COALESCE(oi.unitPrice, p.price)) AS revenue
       FROM OrderItem oi JOIN "Order" o ON o.id = oi.orderId LEFT JOIN Product p ON p.id = oi.productId
       WHERE date(o.createdAt, 'localtime') = date('now', 'localtime') AND o.status != 'CANCELLED'
       GROUP BY COALESCE(oi.name, p.name) ORDER BY revenue DESC LIMIT 6`
    )
    .all() as { name: string; qty: number; revenue: number }[]

  const hourly = db
    .prepare(
      `SELECT CAST(strftime('%H', createdAt, 'localtime') AS INTEGER) AS hour, COUNT(*) AS orders, SUM(total) AS sales
       FROM "Order" WHERE ${today} GROUP BY hour ORDER BY hour`
    )
    .all() as { hour: number; orders: number; sales: number }[]

  const byPayment = db
    .prepare(
      `SELECT paymentMethod AS method, COUNT(*) AS orders, SUM(total) AS sales
       FROM "Order" WHERE ${today} AND paid = 1 GROUP BY paymentMethod ORDER BY sales DESC`
    )
    .all() as { method: string; orders: number; sales: number }[]

  const lowStock = db
    .prepare(`SELECT id, name, stock FROM Product WHERE stock <= 10 ORDER BY stock ASC LIMIT 8`)
    .all() as { id: string; name: string; stock: number }[]

  return { ...totals, top, hourly, byPayment, lowStock }
}

export type TodayStats = ReturnType<typeof getTodayStats>
