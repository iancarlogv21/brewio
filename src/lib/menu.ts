// Shared menu rules — imported by both server and client code.
// Prices are always recomputed on the server from these tables; the client only previews them.

export interface Product {
  id: string
  name: string
  price: number
  category: string
  stock: number
  image: string | null
}

export interface OptionChoice {
  id: string
  label: string
  price: number
}

export interface CartLine {
  key: string
  productId: string
  name: string
  image: string | null
  size: string | null
  addons: string[]
  sugar: string | null
  note: string
  quantity: number
  unitPrice: number
}

export type OrderStatus = 'NEW' | 'PREPARING' | 'READY' | 'CLAIMED' | 'CANCELLED'
export type OrderSource = 'ONLINE' | 'WALKIN'
export type PaymentMethod = 'COUNTER' | 'CASH' | 'GCASH' | 'CARD'

export const STATUS_FLOW: OrderStatus[] = ['NEW', 'PREPARING', 'READY', 'CLAIMED']

export const STATUS_LABEL: Record<OrderStatus, string> = {
  NEW: 'New',
  PREPARING: 'Preparing',
  READY: 'Ready',
  CLAIMED: 'Claimed',
  CANCELLED: 'Cancelled',
}

export const DRINK_CATEGORIES = ['Coffee', 'Frappes & Shakes', 'Other Drinks']
export const FOOD_PAIRING_CATEGORIES = ['Cakes', 'Sandwiches']

export const SIZES: OptionChoice[] = [
  { id: 'Regular', label: 'Regular · 12oz', price: 0 },
  { id: 'Large', label: 'Large · 16oz', price: 20 },
  { id: 'Mega', label: 'Mega · 22oz', price: 35 },
]

export const SUGAR_LEVELS = ['0%', '25%', '50%', '75%', '100%']

const DRINK_ADDONS: OptionChoice[] = [
  { id: 'Extra Espresso Shot', label: 'Extra espresso shot', price: 30 },
  { id: 'Oat Milk', label: 'Oat milk', price: 35 },
  { id: 'Sea Salt Cream Foam', label: 'Sea salt cream foam', price: 35 },
  { id: 'Caramel Drizzle', label: 'Caramel drizzle', price: 20 },
  { id: 'Whipped Cream', label: 'Whipped cream', price: 20 },
]

const RICE_ADDONS: OptionChoice[] = [
  { id: 'Extra Rice', label: 'Extra rice', price: 25 },
  { id: 'Fried Egg', label: 'Sunny-side egg', price: 20 },
  { id: 'Java Rice Upgrade', label: 'Upgrade to java rice', price: 15 },
]

const PASTA_SANDWICH_ADDONS: OptionChoice[] = [
  { id: 'Extra Cheese', label: 'Extra cheese', price: 25 },
  { id: 'Garlic Bread', label: 'Garlic bread on the side', price: 35 },
]

const CAKE_ADDONS: OptionChoice[] = [
  { id: 'Scoop of Vanilla Ice Cream', label: 'Scoop of vanilla ice cream', price: 40 },
]

export function isDrink(category: string) {
  return DRINK_CATEGORIES.includes(category)
}

export function addonsFor(category: string): OptionChoice[] {
  if (isDrink(category)) return DRINK_ADDONS
  if (category === 'Rice Savories') return RICE_ADDONS
  if (category === 'Pasta' || category === 'Sandwiches') return PASTA_SANDWICH_ADDONS
  if (category === 'Cakes') return CAKE_ADDONS
  return []
}

/** Unit price for a product with the given options. Unknown options are ignored. */
export function unitPrice(product: Pick<Product, 'price' | 'category'>, size: string | null, addons: string[]) {
  let total = product.price
  if (isDrink(product.category)) {
    total += SIZES.find((s) => s.id === size)?.price ?? 0
  }
  const allowed = addonsFor(product.category)
  for (const a of new Set(addons)) {
    total += allowed.find((x) => x.id === a)?.price ?? 0
  }
  return total
}

// Loyalty: "Beans". Earn 1 bean per ₱20; 50 beans = ₱50 off (redeemed at the counter).
export const PESOS_PER_BEAN = 20
export const REDEEM_BEANS = 50
export const REDEEM_VALUE = 50

export function beansFor(total: number) {
  return Math.floor(total / PESOS_PER_BEAN)
}

export function peso(n: number) {
  return '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
}

export function formatOrderNo(n: number) {
  return String(n).padStart(3, '0')
}

/** SQLite CURRENT_TIMESTAMP values are UTC without a zone marker. */
export function parseDbDate(value: string) {
  if (value.includes('T')) return new Date(value)
  return new Date(value.replace(' ', 'T') + 'Z')
}

export function lineKey(productId: string, size: string | null, addons: string[], sugar: string | null, note: string) {
  return [productId, size ?? '', [...addons].sort().join('|'), sugar ?? '', note.trim()].join('~')
}

export interface OrderItemView {
  id: string
  name: string
  quantity: number
  size: string | null
  addons: string | null
  sugar: string | null
  note: string | null
  unitPrice: number
}

export interface OrderView {
  id: string
  orderNo: number
  customerName: string | null
  customerPhone: string | null
  status: OrderStatus
  source: OrderSource
  paymentMethod: PaymentMethod
  paid: boolean
  subtotal: number
  discount: number
  total: number
  beansEarned: number
  note: string | null
  createdAt: string
  updatedAt: string | null
  items: OrderItemView[]
}
