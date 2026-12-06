import { DatabaseSync } from 'node:sqlite'
import path from 'path'

const dbPath = path.join(process.cwd(), 'prisma', 'dev.db')

// Reuse one connection across hot reloads in development.
const globalForDb = globalThis as unknown as { __brewioDb?: DatabaseSync }

function open() {
  const db = new DatabaseSync(dbPath)
  // Set the busy timeout first: several build workers / server processes may open the file at once.
  db.exec('PRAGMA busy_timeout = 5000;')
  db.exec('PRAGMA journal_mode = WAL;')
  ensureSchema(db)
  return db
}

function columns(db: DatabaseSync, table: string) {
  return new Set((db.prepare(`PRAGMA table_info("${table}")`).all() as { name: string }[]).map((c) => c.name))
}

function addColumns(db: DatabaseSync, table: string, defs: Record<string, string>) {
  const existing = columns(db, table)
  for (const [name, def] of Object.entries(defs)) {
    if (existing.has(name)) continue
    try {
      db.exec(`ALTER TABLE "${table}" ADD COLUMN ${name} ${def}`)
    } catch (e) {
      // Another process may have added it a moment ago.
      if (!String(e).includes('duplicate column')) throw e
    }
  }
}

/** Creates missing tables and upgrades older databases in place. Safe to run repeatedly. */
export function ensureSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS Product (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      price REAL NOT NULL,
      category TEXT NOT NULL,
      stock INTEGER NOT NULL DEFAULT 100,
      image TEXT
    );
    CREATE TABLE IF NOT EXISTS "Order" (
      id TEXT PRIMARY KEY,
      total REAL NOT NULL,
      customerPhone TEXT,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS OrderItem (
      id TEXT PRIMARY KEY,
      orderId TEXT NOT NULL,
      productId TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      size TEXT NOT NULL DEFAULT 'Regular',
      addons TEXT
    );
    CREATE TABLE IF NOT EXISTS Loyalty (
      id TEXT PRIMARY KEY,
      phone TEXT UNIQUE NOT NULL,
      name TEXT,
      points INTEGER DEFAULT 0
    );
  `)

  addColumns(db, 'Order', {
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
  addColumns(db, 'OrderItem', {
    name: 'TEXT',
    unitPrice: 'REAL',
    sugar: 'TEXT',
    note: 'TEXT',
  })

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_order_status ON "Order"(status);
    CREATE INDEX IF NOT EXISTS idx_order_created ON "Order"(createdAt);
    CREATE INDEX IF NOT EXISTS idx_item_order ON OrderItem(orderId);
  `)
}

export const db = globalForDb.__brewioDb ?? open()
if (process.env.NODE_ENV !== 'production') globalForDb.__brewioDb = db

/** Runs fn inside a transaction (node:sqlite is synchronous, so this is atomic per process). */
export function tx<T>(fn: () => T): T {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = fn()
    db.exec('COMMIT')
    return result
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
}
