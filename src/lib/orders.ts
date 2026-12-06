import 'server-only'
import { SHOP_TIME, db } from './db'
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

export async function getProducts(): Promise<(Product & { sold: number })[]> {
  const rows = await (await db()).all<Product & { sold: number }>(
    `SELECT p.*, COALESCE((SELECT SUM(oi.quantity) FROM OrderItem oi WHERE oi.productId = p.id), 0) AS sold
     FROM Product p ORDER BY CAST(p.id AS INTEGER), p.name`
  )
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

async function loadItems(orderIds: string[]) {
  if (orderIds.length === 0) return new Map<string, ItemRow[]>()
  const placeholders = orderIds.map(() => '?').join(',')
  const rows = await (await db()).all<ItemRow>(
    `SELECT oi.*, p.name AS productName, p.price AS productPrice
     FROM OrderItem oi LEFT JOIN Product p ON p.id = oi.productId
     WHERE oi.orderId IN (${placeholders}) ORDER BY oi.rowid`,
    orderIds
  )
  const map = new Map<string, ItemRow[]>()
  for (const r of rows) {
    const list = map.get(r.orderId) ?? []
    list.push(r)
    map.set(r.orderId, list)
  }
  return map
}

export async function getOrder(id: string): Promise<OrderView | null> {
  const row = await (await db()).get<OrderRow>('SELECT * FROM "Order" WHERE id = ?', [id])
  if (!row) return null
  return toView(row, (await loadItems([id])).get(id) ?? [])
}

export async function getLoyalty(phone: string) {
  return (await db()).get<{ name: string | null; points: number }>('SELECT name, points FROM Loyalty WHERE phone = ?', [phone])
}

/** Active orders plus the most recently claimed/cancelled ones, for the barista queue. */
export async function getQueue(): Promise<OrderView[]> {
  const d = await db()
  const active = await d.all<OrderRow>(
    `SELECT * FROM "Order" WHERE status IN ('NEW','PREPARING','READY') ORDER BY createdAt ASC`
  )
  const done = await d.all<OrderRow>(
    `SELECT * FROM "Order" WHERE status IN ('CLAIMED','CANCELLED')
       AND datetime(createdAt) >= datetime('now','-18 hours') AND orderNo IS NOT NULL
     ORDER BY COALESCE(updatedAt, createdAt) DESC LIMIT 15`
  )
  const rows = [...active, ...done]
  const items = await loadItems(rows.map((r) => r.id))
  return rows.map((r) => toView(r, items.get(r.id) ?? []))
}

export async function getTodayStats() {
  const d = await db()
  const today = `date(createdAt, ${SHOP_TIME}) = date('now', ${SHOP_TIME}) AND status != 'CANCELLED'`
  const totals = await d.get<{ orders: number; sales: number; discounts: number; online: number; unpaid: number }>(
    `SELECT COUNT(*) AS orders, COALESCE(SUM(total),0) AS sales, COALESCE(SUM(discount),0) AS discounts,
              COALESCE(SUM(CASE WHEN source='ONLINE' THEN 1 ELSE 0 END),0) AS online,
              COALESCE(SUM(CASE WHEN paid=0 THEN total ELSE 0 END),0) AS unpaid
       FROM "Order" WHERE ${today}`
  )

  const top = await d.all<{ name: string; qty: number; revenue: number }>(
    `SELECT COALESCE(oi.name, p.name) AS name, SUM(oi.quantity) AS qty,
              SUM(oi.quantity * COALESCE(oi.unitPrice, p.price)) AS revenue
       FROM OrderItem oi JOIN "Order" o ON o.id = oi.orderId LEFT JOIN Product p ON p.id = oi.productId
       WHERE date(o.createdAt, ${SHOP_TIME}) = date('now', ${SHOP_TIME}) AND o.status != 'CANCELLED'
       GROUP BY COALESCE(oi.name, p.name) ORDER BY revenue DESC LIMIT 6`
  )

  const hourly = await d.all<{ hour: number; orders: number; sales: number }>(
    `SELECT CAST(strftime('%H', createdAt, ${SHOP_TIME}) AS INTEGER) AS hour, COUNT(*) AS orders, SUM(total) AS sales
       FROM "Order" WHERE ${today} GROUP BY hour ORDER BY hour`
  )

  const byPayment = await d.all<{ method: string; orders: number; sales: number }>(
    `SELECT paymentMethod AS method, COUNT(*) AS orders, SUM(total) AS sales
       FROM "Order" WHERE ${today} AND paid = 1 GROUP BY paymentMethod ORDER BY sales DESC`
  )

  const lowStock = await d.all<{ id: string; name: string; stock: number }>(
    `SELECT id, name, stock FROM Product WHERE stock <= 10 ORDER BY stock ASC LIMIT 8`
  )

  const t = totals ?? { orders: 0, sales: 0, discounts: 0, online: 0, unpaid: 0 }
  return { ...t, top, hourly, byPayment, lowStock }
}

export type TodayStats = Awaited<ReturnType<typeof getTodayStats>>
