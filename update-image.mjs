import { DatabaseSync } from 'node:sqlite'
import path from 'path'

const dbPath = path.join(process.cwd(), 'prisma', 'dev.db')
const db = new DatabaseSync(dbPath)

const stmt = db.prepare('UPDATE Product SET image = ? WHERE name LIKE ?')
stmt.run(
  'https://images.unsplash.com/photo-1485808191679-5f86510681a2?auto=format&fit=crop&w=500&q=80',
  '%Caramel Macchiato%'
)

console.log('Caramel Macchiato image updated successfully!')