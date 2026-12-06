'use client'

import { useCallback, useEffect, useState } from 'react'
import { peso } from '../../lib/menu'
import type { TodayStats } from '../../lib/orders'

const PAY_LABEL: Record<string, string> = { CASH: 'Cash', GCASH: 'GCash', CARD: 'Card', COUNTER: 'Counter' }

export default function Sales({ load }: { load: () => Promise<TodayStats | null> }) {
  const [stats, setStats] = useState<TodayStats | null>(null)
  const [updated, setUpdated] = useState<Date | null>(null)

  const refresh = useCallback(
    () =>
      load().then((s) => {
        if (s) {
          setStats(s)
          setUpdated(new Date())
        }
      }),
    [load]
  )

  useEffect(() => {
    const first = window.setTimeout(refresh, 0)
    const id = window.setInterval(refresh, 30000)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(id)
    }
  }, [refresh])

  if (!stats) return <div className="grid h-full place-items-center text-sm text-latte">Loading today’s numbers…</div>

  const avg = stats.orders ? stats.sales / stats.orders : 0
  const topMax = Math.max(1, ...stats.top.map((t) => t.revenue))

  return (
    <div className="h-full overflow-y-auto p-3 pb-24 sm:p-5 md:pb-5">
      <div className="mx-auto max-w-5xl space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-caramel-dark">Today</p>
            <h2 className="font-display text-2xl font-semibold">Sales overview</h2>
          </div>
          <button onClick={refresh} className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold ring-1 ring-oat">
            ↻ {updated?.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Gross sales" value={peso(stats.sales)} hero />
          <Stat label="Orders" value={String(stats.orders)} sub={`${stats.online} online · ${stats.orders - stats.online} walk-in`} />
          <Stat label="Average ticket" value={peso(Math.round(avg))} sub="Upsell a cake to grow this" />
          <Stat label="Still to collect" value={peso(stats.unpaid)} sub={stats.discounts ? `${peso(stats.discounts)} beans redeemed` : 'Unpaid online orders'} />
        </div>

        <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
          <Card title="Sales by hour">
            <HourlyChart data={stats.hourly} />
          </Card>
          <Card title="Payments collected">
            {stats.byPayment.length === 0 ? (
              <Empty />
            ) : (
              <table className="w-full text-sm">
                <tbody className="divide-y divide-oat">
                  {stats.byPayment.map((p) => (
                    <tr key={p.method}>
                      <td className="py-2 font-semibold">{PAY_LABEL[p.method] ?? p.method}</td>
                      <td className="py-2 text-right text-mocha">{p.orders} orders</td>
                      <td className="py-2 text-right font-bold tabular-nums">{peso(p.sales)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </div>

        <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
          <Card title="Top sellers by revenue">
            {stats.top.length === 0 ? (
              <Empty />
            ) : (
              <ul className="space-y-3">
                {stats.top.map((t) => (
                  <li key={t.name}>
                    <div className="flex justify-between text-sm">
                      <span className="truncate font-semibold">{t.name}</span>
                      <span className="shrink-0 pl-2 tabular-nums"><span className="text-mocha">{t.qty} sold · </span><b>{peso(t.revenue)}</b></span>
                    </div>
                    <div className="mt-1 h-2 rounded-full bg-oat">
                      <div className="h-full rounded-full bg-caramel" style={{ width: `${(t.revenue / topMax) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Running low">
            {stats.lowStock.length === 0 ? (
              <p className="py-6 text-center text-sm text-matcha">✓ Everything is well stocked</p>
            ) : (
              <ul className="divide-y divide-oat text-sm">
                {stats.lowStock.map((p) => (
                  <li key={p.id} className="flex justify-between py-2">
                    <span className="truncate">{p.name}</span>
                    <span className={`font-bold ${p.stock <= 0 ? 'text-red-700' : 'text-caramel-dark'}`}>{p.stock <= 0 ? '⚠ Sold out' : `▲ ${p.stock} left`}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}

function Stat({ label, value, sub, hero }: { label: string; value: string; sub?: string; hero?: boolean }) {
  return (
    <div className={`rounded-3xl p-4 shadow-soft ring-1 sm:p-5 ${hero ? 'bg-espresso text-white ring-espresso' : 'bg-white ring-oat'}`}>
      <p className={`text-xs font-semibold ${hero ? 'text-white/60' : 'text-mocha'}`}>{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold tabular-nums sm:text-3xl">{value}</p>
      {sub && <p className={`mt-1 text-[11px] ${hero ? 'text-white/50' : 'text-latte'}`}>{sub}</p>}
    </div>
  )
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl bg-white p-4 shadow-soft ring-1 ring-oat sm:p-5">
      <h3 className="mb-3 text-sm font-bold">{title}</h3>
      {children}
    </section>
  )
}

function Empty() {
  return <p className="py-6 text-center text-sm text-latte">No sales yet today.</p>
}

function fmtHour(h: number) {
  const suffix = h < 12 ? 'a' : 'p'
  return `${h % 12 === 0 ? 12 : h % 12}${suffix}`
}

/** Single-series bar chart: one hue, thin bars, rounded tops, hover tooltip, recessive baseline. */
function HourlyChart({ data }: { data: { hour: number; orders: number; sales: number }[] }) {
  const [hover, setHover] = useState<number | null>(null)
  if (data.length === 0) return <Empty />
  const first = Math.min(7, ...data.map((d) => d.hour))
  const last = Math.max(new Date().getHours(), ...data.map((d) => d.hour))
  const hours = Array.from({ length: last - first + 1 }, (_, i) => first + i)
  const byHour = new Map(data.map((d) => [d.hour, d]))
  const max = Math.max(...data.map((d) => d.sales))
  const peak = data.reduce((a, b) => (b.sales > a.sales ? b : a))
  const h = hover !== null ? byHour.get(hover) : null

  return (
    <div>
      <p className="mb-2 h-5 text-xs text-mocha">
        {h ? (
          <><b className="text-espresso">{fmtHour(hover!)}</b> · {peso(h.sales)} · {h.orders} orders</>
        ) : hover !== null ? (
          <><b className="text-espresso">{fmtHour(hover)}</b> · no sales</>
        ) : (
          <>Peak at <b className="text-espresso">{fmtHour(peak.hour)}</b> · {peso(peak.sales)}</>
        )}
      </p>
      <div className="flex h-40 items-end gap-[2px] border-b border-oat" onMouseLeave={() => setHover(null)} role="img" aria-label="Sales by hour">
        {hours.map((hr) => {
          const d = byHour.get(hr)
          const pct = d ? Math.max(3, (d.sales / max) * 100) : 0
          return (
            <button
              key={hr}
              type="button"
              onMouseEnter={() => setHover(hr)}
              onFocus={() => setHover(hr)}
              onClick={() => setHover(hr)}
              className="group flex h-full flex-1 items-end justify-center"
              aria-label={`${fmtHour(hr)}: ${d ? peso(d.sales) : 'no sales'}`}
            >
              <span
                className={`block w-full max-w-7 rounded-t-[4px] transition-colors ${hover === hr ? 'bg-caramel-dark' : 'bg-caramel'}`}
                style={{ height: `${pct}%` }}
              />
            </button>
          )
        })}
      </div>
      <div className="mt-1 flex gap-[2px] text-[10px] text-latte">
        {hours.map((hr, i) => (
          <span key={hr} className="flex-1 text-center">{i % 3 === 0 || i === hours.length - 1 ? fmtHour(hr) : ''}</span>
        ))}
      </div>
    </div>
  )
}
