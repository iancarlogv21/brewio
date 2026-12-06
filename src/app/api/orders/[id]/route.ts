import { getLoyalty, getOrder } from '../../../../lib/orders'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const order = getOrder(id)
  if (!order) return Response.json({ error: 'Not found' }, { status: 404 })
  const beans = order.customerPhone ? (getLoyalty(order.customerPhone)?.points ?? 0) : null
  // Don't echo the phone number back to whoever holds the link.
  return Response.json(
    { order: { ...order, customerPhone: null }, beans },
    { headers: { 'Cache-Control': 'no-store' } }
  )
}
