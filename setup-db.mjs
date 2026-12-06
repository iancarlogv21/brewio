// Seeds the Brewio menu and clears all orders and loyalty data.
//   Local file:  node setup-db.mjs
//   Turso:       node --env-file=.env.local setup-db.mjs   (with TURSO_DATABASE_URL / TURSO_AUTH_TOKEN set)
import { createClient } from '@libsql/client'
import path from 'path'
import fs from 'fs'

const remote = process.env.TURSO_DATABASE_URL
let db
if (remote) {
  db = createClient({ url: remote, authToken: process.env.TURSO_AUTH_TOKEN })
} else {
  const file = path.join(process.cwd(), 'prisma', 'dev.db')
  fs.mkdirSync(path.dirname(file), { recursive: true })
  db = createClient({ url: 'file:' + file.split(path.sep).join('/') })
}

await db.batch(
  [
    `CREATE TABLE IF NOT EXISTS Product (id TEXT PRIMARY KEY, name TEXT NOT NULL, price REAL NOT NULL,
      category TEXT NOT NULL, stock INTEGER NOT NULL DEFAULT 100, image TEXT)`,
    `CREATE TABLE IF NOT EXISTS "Order" (id TEXT PRIMARY KEY, orderNo INTEGER, total REAL NOT NULL,
      subtotal REAL, discount REAL NOT NULL DEFAULT 0, customerName TEXT, customerPhone TEXT,
      status TEXT NOT NULL DEFAULT 'NEW', source TEXT NOT NULL DEFAULT 'WALKIN',
      paymentMethod TEXT NOT NULL DEFAULT 'CASH', paid INTEGER NOT NULL DEFAULT 1,
      beansEarned INTEGER NOT NULL DEFAULT 0, note TEXT, createdAt DATETIME DEFAULT CURRENT_TIMESTAMP, updatedAt TEXT)`,
    `CREATE TABLE IF NOT EXISTS OrderItem (id TEXT PRIMARY KEY, orderId TEXT NOT NULL, productId TEXT NOT NULL,
      quantity INTEGER NOT NULL, size TEXT NOT NULL DEFAULT 'Regular', addons TEXT, name TEXT, unitPrice REAL,
      sugar TEXT, note TEXT)`,
    `CREATE TABLE IF NOT EXISTS Loyalty (id TEXT PRIMARY KEY, phone TEXT UNIQUE NOT NULL, name TEXT, points INTEGER DEFAULT 0)`,
    'DELETE FROM OrderItem',
    'DELETE FROM "Order"',
    'DELETE FROM Loyalty',
    'DELETE FROM Product',
  ],
  'write'
)

const products = [
  // Appetizers & Salads
  { id: '1', name: 'Classic Chicken Wings', price: 180, category: 'Appetizers & Salads', stock: 40, image: 'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?auto=format&fit=crop&w=500&q=80' },
  { id: '2', name: 'Honey Patis Chicken Wings', price: 190, category: 'Appetizers & Salads', stock: 35, image: 'https://images.unsplash.com/photo-1527477396000-e27163b481c2?auto=format&fit=crop&w=500&q=80' },
  { id: '3', name: 'Buffalo Chicken Wings', price: 190, category: 'Appetizers & Salads', stock: 35, image: 'https://images.unsplash.com/photo-1608039829572-78524f79c4c7?auto=format&fit=crop&w=500&q=80' },
  { id: '4', name: 'Nachos Supreme', price: 160, category: 'Appetizers & Salads', stock: 50, image: 'https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?auto=format&fit=crop&w=500&q=80' },
  { id: '5', name: 'Chicken Tenders', price: 170, category: 'Appetizers & Salads', stock: 40, image: 'https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=500&q=80' },
  { id: '6', name: 'Buffalo Tenders', price: 180, category: 'Appetizers & Salads', stock: 30, image: 'https://images.unsplash.com/photo-1562967916-eb82221dfb92?auto=format&fit=crop&w=500&q=80' },
  { id: '7', name: 'Potato Mojos', price: 130, category: 'Appetizers & Salads', stock: 60, image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=500&q=80' },
  { id: '8', name: 'Korean Chicken Pop', price: 170, category: 'Appetizers & Salads', stock: 45, image: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=500&q=80' },
  { id: '9', name: 'Fish & Chips', price: 210, category: 'Appetizers & Salads', stock: 25, image: 'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=500&q=80' },
  { id: '10', name: 'Chicken Caesar Salad', price: 190, category: 'Appetizers & Salads', stock: 30, image: 'https://images.unsplash.com/photo-1550304943-4f24f54ddde9?auto=format&fit=crop&w=500&q=80' },
  { id: '11', name: 'Tuna Salad', price: 170, category: 'Appetizers & Salads', stock: 25, image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=500&q=80' },
  { id: '12', name: 'Asian Sesame Salad', price: 180, category: 'Appetizers & Salads', stock: 25, image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=500&q=80' },

  // Rice Savories
  { id: '13', name: 'Boneless Bangus', price: 190, category: 'Rice Savories', stock: 30, image: 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=500&q=80' },
  { id: '14', name: 'Breaded Pork Chop', price: 180, category: 'Rice Savories', stock: 35, image: 'https://images.unsplash.com/photo-1432139555190-58524dae6a55?auto=format&fit=crop&w=500&q=80' },
  { id: '15', name: 'Cordon Bleu', price: 220, category: 'Rice Savories', stock: 25, image: 'https://images.unsplash.com/photo-1600891964599-f61ba0e24092?auto=format&fit=crop&w=500&q=80' },
  { id: '16', name: 'Fish Fillet', price: 180, category: 'Rice Savories', stock: 30, image: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=500&q=80' },
  { id: '17', name: 'Fried Chicken', price: 160, category: 'Rice Savories', stock: 50, image: 'https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?auto=format&fit=crop&w=500&q=80' },
  { id: '18', name: 'Grilled Chicken', price: 190, category: 'Rice Savories', stock: 35, image: 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&w=500&q=80' },
  { id: '19', name: 'Lechon Kawali', price: 210, category: 'Rice Savories', stock: 40, image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=500&q=80' },
  { id: '20', name: 'Pork Belly', price: 200, category: 'Rice Savories', stock: 35, image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=500&q=80' },
  { id: '21', name: 'Pork Sisig', price: 190, category: 'Rice Savories', stock: 45, image: 'https://images.unsplash.com/photo-1604908177453-7462950a6a3b?auto=format&fit=crop&w=500&q=80' },
  { id: '22', name: 'Roasted Chicken', price: 200, category: 'Rice Savories', stock: 30, image: 'https://images.unsplash.com/photo-1598103442097-8b74394b95c6?auto=format&fit=crop&w=500&q=80' },
  { id: '23', name: 'Sweet & Sour Fish', price: 190, category: 'Rice Savories', stock: 25, image: 'https://images.unsplash.com/photo-1580476262798-bddd9f4b7369?auto=format&fit=crop&w=500&q=80' },

  // Pasta
  { id: '24', name: 'Baked Mac', price: 160, category: 'Pasta', stock: 35, image: 'https://images.unsplash.com/photo-1543339308-43e59d6b73a6?auto=format&fit=crop&w=500&q=80' },
  { id: '25', name: 'Baked Mac & Chicken', price: 190, category: 'Pasta', stock: 30, image: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=500&q=80' },
  { id: '26', name: 'Carbonara', price: 180, category: 'Pasta', stock: 40, image: 'https://images.unsplash.com/photo-1612874742237-6526221588e3?auto=format&fit=crop&w=500&q=80' },
  { id: '27', name: 'Lasagna Supreme', price: 200, category: 'Pasta', stock: 25, image: 'https://images.unsplash.com/photo-1574894709920-11b28e7367e3?auto=format&fit=crop&w=500&q=80' },
  { id: '28', name: 'Spaghetti & Cordon Bleu', price: 220, category: 'Pasta', stock: 20, image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=500&q=80' },
  { id: '29', name: 'Spaghetti Bolognese', price: 170, category: 'Pasta', stock: 40, image: 'https://images.unsplash.com/photo-1622973536968-3ead9e780960?auto=format&fit=crop&w=500&q=80' },

  // Sandwiches
  { id: '30', name: 'Beanery Club Sandwich', price: 190, category: 'Sandwiches', stock: 30, image: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=500&q=80' },
  { id: '31', name: 'Chicken Sandwich', price: 160, category: 'Sandwiches', stock: 35, image: 'https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=500&q=80' },
  { id: '32', name: 'Ham & Cheese Sandwich', price: 140, category: 'Sandwiches', stock: 40, image: 'https://images.unsplash.com/photo-1553909489-cd47e0907980?auto=format&fit=crop&w=500&q=80' },
  { id: '33', name: 'Japanese Pancake', price: 150, category: 'Sandwiches', stock: 25, image: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=500&q=80' },
  { id: '34', name: 'Philly Cheesesteak', price: 210, category: 'Sandwiches', stock: 25, image: 'https://images.unsplash.com/photo-1509722747041-616f39b57569?auto=format&fit=crop&w=500&q=80' },
  { id: '35', name: 'Tuna Melt', price: 150, category: 'Sandwiches', stock: 30, image: 'https://images.unsplash.com/photo-1539252554453-80ab65ce3586?auto=format&fit=crop&w=500&q=80' },

  // Cakes & Pastries
  { id: '36', name: 'Baked Blueberry Cheesecake', price: 170, category: 'Cakes', stock: 20, image: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=500&q=80' },
  { id: '37', name: 'Baked Cherry Cheesecake', price: 170, category: 'Cakes', stock: 20, image: 'https://images.unsplash.com/photo-1524351199678-941a58a3df50?auto=format&fit=crop&w=500&q=80' },
  { id: '38', name: 'Belgian Cake', price: 160, category: 'Cakes', stock: 25, image: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=500&q=80' },
  { id: '39', name: 'Caramel Almond Cake', price: 160, category: 'Cakes', stock: 20, image: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=500&q=80' },
  { id: '40', name: 'Carrot Cake', price: 150, category: 'Cakes', stock: 25, image: 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=500&q=80' },
  { id: '41', name: 'Chocolate Almond Cheesecake', price: 180, category: 'Cakes', stock: 15, image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=500&q=80' },
  { id: '42', name: 'Deep Dark Chocolate Cake', price: 170, category: 'Cakes', stock: 30, image: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=500&q=80' },
  { id: '43', name: 'Hazelnut Fantasy', price: 180, category: 'Cakes', stock: 20, image: 'https://images.unsplash.com/photo-1606890737304-57a1ca8a5b62?auto=format&fit=crop&w=500&q=80' },
  { id: '44', name: 'KitKat Cheesecake', price: 190, category: 'Cakes', stock: 15, image: 'https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?auto=format&fit=crop&w=500&q=80' },
  { id: '45', name: 'Oreo Cheesecake', price: 180, category: 'Cakes', stock: 25, image: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=500&q=80' },
  { id: '46', name: 'Red Velvet Cheesecake', price: 180, category: 'Cakes', stock: 20, image: 'https://images.unsplash.com/photo-1586985289688-ca3cf47d3e6e?auto=format&fit=crop&w=500&q=80' },
  { id: '47', name: 'Ube Royale Cake', price: 160, category: 'Cakes', stock: 25, image: 'https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?auto=format&fit=crop&w=500&q=80' },

  // Coffee
  { id: '48', name: 'Café Americano', price: 130, category: 'Coffee', stock: 50, image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=500&q=80' },
  { id: '49', name: 'Café Latte', price: 140, category: 'Coffee', stock: 50, image: 'https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?auto=format&fit=crop&w=500&q=80' },
  { id: '50', name: 'Café Mocha', price: 150, category: 'Coffee', stock: 40, image: 'https://images.unsplash.com/photo-1572442388796-11668a67e53d?auto=format&fit=crop&w=500&q=80' },
  { id: '51', name: 'Cappuccino', price: 140, category: 'Coffee', stock: 45, image: 'https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&w=500&q=80' },
  { id: '52', name: 'Iced Café Latte', price: 150, category: 'Coffee', stock: 60, image: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=500&q=80' },
  { id: '53', name: 'Iced Mocha', price: 160, category: 'Coffee', stock: 50, image: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=500&q=80' },

  // Frappes & Shakes
  { id: '54', name: 'Chocolate Shake', price: 150, category: 'Frappes & Shakes', stock: 40, image: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=500&q=80' },
  { id: '55', name: 'Cookies & Cream', price: 160, category: 'Frappes & Shakes', stock: 40, image: 'https://images.unsplash.com/photo-1579954115545-a95591f28bfc?auto=format&fit=crop&w=500&q=80' },
  { id: '56', name: 'French Vanilla', price: 150, category: 'Frappes & Shakes', stock: 35, image: 'https://images.unsplash.com/photo-1570197788417-0e82375c9371?auto=format&fit=crop&w=500&q=80' },
  { id: '57', name: 'Green Tea Frappe', price: 170, category: 'Frappes & Shakes', stock: 35, image: 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?auto=format&fit=crop&w=500&q=80' },
  { id: '58', name: 'Latte Frappe', price: 160, category: 'Frappes & Shakes', stock: 40, image: 'https://images.unsplash.com/photo-1514066558159-fc8c737ef259?auto=format&fit=crop&w=500&q=80' },
  { id: '59', name: 'Mocha Frappe', price: 170, category: 'Frappes & Shakes', stock: 45, image: 'https://images.unsplash.com/photo-1577805947697-89e18249d767?auto=format&fit=crop&w=500&q=80' },
  { id: '60', name: 'Mocha Macadamia', price: 180, category: 'Frappes & Shakes', stock: 30, image: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=500&q=80' },
  { id: '61', name: 'Oreo Espresso', price: 170, category: 'Frappes & Shakes', stock: 35, image: 'https://images.unsplash.com/photo-1579954115545-a95591f28bfc?auto=format&fit=crop&w=500&q=80' },
  { id: '62', name: 'Mango Nilla', price: 150, category: 'Frappes & Shakes', stock: 30, image: 'https://images.unsplash.com/photo-1546173159-315724a31696?auto=format&fit=crop&w=500&q=80' },
  { id: '63', name: 'Jello Freeze', price: 140, category: 'Frappes & Shakes', stock: 30, image: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=500&q=80' },

  // Other Drinks
  { id: '64', name: 'Honey Lemon Tea', price: 120, category: 'Other Drinks', stock: 45, image: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=500&q=80' },
  { id: '65', name: 'Hot Chocolate', price: 130, category: 'Other Drinks', stock: 40, image: 'https://images.unsplash.com/photo-1542990253-0d0f5be5f0ed?auto=format&fit=crop&w=500&q=80' },
  { id: '66', name: 'Iced Chocolate', price: 140, category: 'Other Drinks', stock: 40, image: 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=500&q=80' },
  { id: '67', name: 'Lemonade', price: 110, category: 'Other Drinks', stock: 50, image: 'https://images.unsplash.com/photo-1621263764928-df1444c5e859?auto=format&fit=crop&w=500&q=80' },
]

await db.batch(
  products.map((p) => ({
    sql: 'INSERT INTO Product (id, name, price, category, stock, image) VALUES (?, ?, ?, ?, ?, ?)',
    args: [p.id, p.name, p.price, p.category, p.stock, p.image],
  })),
  'write'
)

console.log(`Brewio menu seeded (${products.length} items) on ${remote ? 'Turso' : 'local file'}. Orders and loyalty cleared.`)
db.close()
