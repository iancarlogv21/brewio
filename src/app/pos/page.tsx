import { connection } from 'next/server'
import { demoPin, isDemo, isStaff } from '../../lib/auth'
import { getProducts, getQueue } from '../../lib/orders'
import PinLogin from '../../components/pos/PinLogin'
import POSApp from '../../components/pos/POSApp'

export const metadata = { title: 'Brewio POS' }

export default async function POSPage() {
  await connection()
  if (!(await isStaff())) return <PinLogin demoPin={demoPin()} />
  const [products, queue] = await Promise.all([getProducts(), getQueue()])
  return <POSApp products={products} initialQueue={queue} demo={isDemo()} />
}
