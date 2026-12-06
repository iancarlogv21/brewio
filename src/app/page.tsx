import { connection } from 'next/server'
import { getProducts } from '../lib/orders'
import { isDemo } from '../lib/auth'
import Landing from '../components/landing/Landing'

const FALLBACK_FEATURED = ['52', '59', '49', '44', '21', '55', '51', '46']

export default async function Home() {
  await connection() // bestsellers come from live sales
  const products = await getProducts()
  const bySales = products.filter((p) => p.sold > 0 && p.stock > 0).sort((a, b) => b.sold - a.sold)
  const featured = (
    bySales.length >= 4
      ? bySales
      : FALLBACK_FEATURED.map((id) => products.find((p) => p.id === id)).filter((p) => p !== undefined)
  ).slice(0, 8)
  return <Landing featured={featured} itemCount={products.length} demo={isDemo()} />
}
