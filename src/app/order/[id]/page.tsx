import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { getLoyalty, getOrder } from '../../../lib/orders'
import OrderTracker from '../../../components/customer/OrderTracker'

export const metadata = { title: 'Your order — Brewio' }

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  await connection()
  const { id } = await params
  const order = await getOrder(id)
  if (!order) notFound()
  const beans = order.customerPhone ? ((await getLoyalty(order.customerPhone))?.points ?? 0) : null
  return <OrderTracker initial={{ ...order, customerPhone: null }} initialBeans={beans} />
}
