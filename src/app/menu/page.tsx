import { connection } from 'next/server'
import { getProducts } from '../../lib/orders'
import { isDemo } from '../../lib/auth'
import CustomerMenu from '../../components/customer/CustomerMenu'

export const metadata = { title: 'Menu — Brewio' }

export default async function MenuPage() {
  await connection() // menu and stock are live data
  const products = await getProducts()
  return <CustomerMenu products={products} demo={isDemo()} />
}
