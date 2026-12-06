import { isStaff } from '../../../../lib/auth'
import { getProducts, getTodayStats } from '../../../../lib/orders'

export async function GET() {
  if (!(await isStaff())) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  return Response.json(
    { stats: await getTodayStats(), products: await getProducts() },
    { headers: { 'Cache-Control': 'no-store' } }
  )
}
