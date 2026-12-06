import { isStaff } from '../../../../lib/auth'
import { getQueue } from '../../../../lib/orders'

export async function GET() {
  if (!(await isStaff())) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  return Response.json({ orders: await getQueue() }, { headers: { 'Cache-Control': 'no-store' } })
}
