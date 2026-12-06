import { connection } from 'next/server'
import { isStaff } from '../../lib/auth'
import { getProducts, getQueue } from '../../lib/orders'
import PinLogin from '../../components/pos/PinLogin'
import POSApp from '../../components/pos/POSApp'

export const metadata = { title: 'Brewio POS' }

export default async function POSPage() {
  await connection()
  if (!(await isStaff())) return <PinLogin />
  return <POSApp products={getProducts()} initialQueue={getQueue()} />
}
