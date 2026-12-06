import { connection } from 'next/server'
import { getProducts } from '../lib/orders'
import CustomerMenu from '../components/customer/CustomerMenu'

export default async function Home() {
  await connection() // menu and stock are live data
  const products = getProducts()
  return <CustomerMenu products={products} />
}
