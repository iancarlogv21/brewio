import 'server-only'
import path from 'path'
import { createClient, type Client, type InArgs, type ResultSet, type Transaction } from '@libsql/client'

// Turso in production (TURSO_DATABASE_URL + TURSO_AUTH_TOKEN), local SQLite file otherwise.
function makeClient() {
  const url = process.env.TURSO_DATABASE_URL
  if (url) return createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN })
  const file = path.join(process.cwd(), 'prisma', 'dev.db').replace(/\\/g, '/')
  return createClient({ url: `file:${file}` })
}

/**
 * SQLite modifier that shifts UTC timestamps to shop time. Servers (Vercel, Turso) run in UTC,
 * so 'localtime' would roll the business day over at 8AM in Manila.
 */
export const SHOP_TIME = `'${Number(process.env.SHOP_UTC_OFFSET_HOURS ?? 8) >= 0 ? '+' : ''}${Number(process.env.SHOP_UTC_OFFSET_HOURS ?? 8)} hours'`

// Reuse one client (and one schema check) across hot reloads and requests.
const g = globalThis as unknown as { __brewioDb?: Client; __brewioReady?: Promise<void> }
const client = g.__brewioDb ?? makeClient()
g.__brewioDb = client

type Executor = Pick<Client, 'execute'> | Transaction

function toObjects<T>(rs: ResultSet): T[] {
  return rs.rows.map((row) => Object.fromEntries(rs.columns.map((c, i) => [c, row[i]])) as T)
}

/** Query helpers bound to the client or to an open transaction. */
export function q(ex: Executor) {
  return {
    all: async <T>(sql: string, args: InArgs = []) => toObjects<T>(await ex.execute({ sql, args })),
    get: async <T>(sql: string, args: InArgs = []) => toObjects<T>(await ex.execute({ sql, args }))[0] as T | undefined,
    run: async (sql: string, args: InArgs = []) => ex.execute({ sql, args }),
  }
}

async function columns(table: string) {
  const rows = await q(client).all<{ name: string }>(`PRAGMA table_info("${table}")`)
  return new Set(rows.map((c) => c.name))
}

async function addColumns(table: string, defs: Record<string, string>) {
  const existing = await columns(table)
  for (const [name, def] of Object.entries(defs)) {
    if (existing.has(name)) continue
    try {
      await client.execute(`ALTER TABLE "${table}" ADD COLUMN ${name} ${def}`)
    } catch (e) {
      // Another instance may have added it a moment ago.
      if (!String(e).includes('duplicate column')) throw e
    }
  }
}

/** Creates missing tables and upgrades older databases in place. Safe to run repeatedly. */
async function ensureSchema() {
  if (!process.env.TURSO_DATABASE_URL) {
    await client.execute('PRAGMA busy_timeout = 5000')
    await client.execute('PRAGMA journal_mode = WAL')
  }
  await client.batch(
    [
      `CREATE TABLE IF NOT EXISTS Product (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, price REAL NOT NULL, category TEXT NOT NULL,
        stock INTEGER NOT NULL DEFAULT 100, image TEXT)`,
      `CREATE TABLE IF NOT EXISTS "Order" (
        id TEXT PRIMARY KEY, total REAL NOT NULL, customerPhone TEXT,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP)`,
      `CREATE TABLE IF NOT EXISTS OrderItem (
        id TEXT PRIMARY KEY, orderId TEXT NOT NULL, productId TEXT NOT NULL, quantity INTEGER NOT NULL,
        size TEXT NOT NULL DEFAULT 'Regular', addons TEXT)`,
      `CREATE TABLE IF NOT EXISTS Loyalty (
        id TEXT PRIMARY KEY, phone TEXT UNIQUE NOT NULL, name TEXT, points INTEGER DEFAULT 0)`,
    ],
    'write'
  )

  await addColumns('Order', {
    orderNo: 'INTEGER',
    customerName: 'TEXT',
    status: "TEXT NOT NULL DEFAULT 'CLAIMED'",
    source: "TEXT NOT NULL DEFAULT 'WALKIN'",
    paymentMethod: "TEXT NOT NULL DEFAULT 'CASH'",
    paid: 'INTEGER NOT NULL DEFAULT 1',
    subtotal: 'REAL',
    discount: 'REAL NOT NULL DEFAULT 0',
    beansEarned: 'INTEGER NOT NULL DEFAULT 0',
    note: 'TEXT',
    updatedAt: 'TEXT',
  })
  await addColumns('OrderItem', { name: 'TEXT', unitPrice: 'REAL', sugar: 'TEXT', note: 'TEXT' })

  await client.batch(
    [
      'CREATE INDEX IF NOT EXISTS idx_order_status ON "Order"(status)',
      'CREATE INDEX IF NOT EXISTS idx_order_created ON "Order"(createdAt)',
      'CREATE INDEX IF NOT EXISTS idx_item_order ON OrderItem(orderId)',
    ],
    'write'
  )
}

/** The database, ready to query (schema checked once per server process). */
export async function db() {
  if (!g.__brewioReady) {
    g.__brewioReady = ensureSchema().catch((e) => {
      g.__brewioReady = undefined
      throw e
    })
  }
  await g.__brewioReady
  return q(client)
}

/** Runs fn inside a write transaction; rolls back if it throws. */
export async function tx<T>(fn: (t: ReturnType<typeof q>) => Promise<T>): Promise<T> {
  await db()
  const t = await client.transaction('write')
  try {
    const result = await fn(q(t))
    await t.commit()
    return result
  } catch (e) {
    await t.rollback()
    throw e
  } finally {
    t.close()
  }
}
