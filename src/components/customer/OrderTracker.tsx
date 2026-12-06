'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { CupIcon } from '../ProductImage'
import { chime } from '../chime'
import { describeLine } from '../useCart'
import { REDEEM_BEANS, REDEEM_VALUE, formatOrderNo, peso, type OrderStatus, type OrderView } from '../../lib/menu'

const STEPS: { status: OrderStatus; title: string; body: string }[] = [
  { status: 'NEW', title: 'Order received', body: 'The bar has your order.' },
  { status: 'PREPARING', title: 'Being prepared', body: 'Your barista is on it.' },
  { status: 'READY', title: 'Ready for pickup', body: 'Head to the counter and show your number.' },
  { status: 'CLAIMED', title: 'Enjoy!', body: 'Thanks for brewing with us.' },
]

export default function OrderTracker({ initial, initialBeans }: { initial: OrderView; initialBeans: number | null }) {
  const [order, setOrder] = useState(initial)
  const [beans, setBeans] = useState(initialBeans)
  const prevStatus = useRef(initial.status)

  useEffect(() => {
    if (order.status === 'CLAIMED' || order.status === 'CANCELLED') return
    let stop = false
    const tick = async () => {
      if (document.hidden) return
      try {
        const res = await fetch(`/api/orders/${order.id}`, { cache: 'no-store' })
        if (!res.ok || stop) return
        const data = (await res.json()) as { order: OrderView; beans: number | null }
        setOrder(data.order)
        setBeans(data.beans)
      } catch {}
    }
    const id = window.setInterval(tick, 4000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      stop = true
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [order.id, order.status])

  useEffect(() => {
    if (order.status === 'READY' && prevStatus.current !== 'READY') {
      chime('ready')
      navigator.vibrate?.([200, 100, 200, 100, 400])
    }
    prevStatus.current = order.status
    document.title = order.status === 'READY' ? `✅ #${formatOrderNo(order.orderNo)} is ready! — Brewio` : `#${formatOrderNo(order.orderNo)} — Brewio`
  }, [order.status, order.orderNo])

  const stepIndex = STEPS.findIndex((s) => s.status === order.status)
  const ready = order.status === 'READY'
  const cancelled = order.status === 'CANCELLED'
  const placedAt = new Date(order.createdAt)

  return (
    <div className="min-h-dvh bg-crema">
      <div className={`grain relative overflow-hidden pb-24 pt-5 text-white transition-colors duration-700 ${ready ? 'bg-matcha' : cancelled ? 'bg-stone-600' : 'bg-espresso'}`}>
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-caramel/30 blur-3xl" />
        <div className="relative mx-auto flex max-w-lg items-center justify-between px-5">
          <Link href="/menu" className="flex items-center gap-2 text-sm font-semibold text-white/80 hover:text-white">
            ← Menu
          </Link>
          <span className="font-display text-lg font-semibold">Brewio</span>
        </div>

        <div className="relative mx-auto mt-8 max-w-lg px-5 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/70">
            {cancelled ? 'Order cancelled' : ready ? 'Your order is ready!' : 'Order number'}
          </p>
          <p className={`mt-1 font-display text-[5.5rem] font-semibold leading-none tracking-tight tabular-nums sm:text-[7rem] ${ready ? 'animate-pop' : ''}`}>
            #{formatOrderNo(order.orderNo)}
          </p>
          {order.customerName && <p className="mt-2 text-lg font-semibold text-white/90">for {order.customerName}</p>}
          <p className="mt-1 text-sm text-white/60">
            Placed {placedAt.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })}
          </p>
        </div>
      </div>

      <div className="relative mx-auto -mt-16 max-w-lg space-y-4 px-4 pb-12">
        {/* Progress */}
        <div className="rounded-[28px] bg-foam p-5 shadow-lift ring-1 ring-oat sm:p-6">
          {cancelled ? (
            <div className="text-center">
              <p className="font-semibold">This order was cancelled.</p>
              <p className="mt-1 text-sm text-mocha">Please talk to our cashier if you think this is a mistake.</p>
            </div>
          ) : (
            <ol className="relative">
              {STEPS.map((s, i) => {
                const done = i < stepIndex
                const current = i === stepIndex
                return (
                  <li key={s.status} className="relative flex gap-4 pb-6 last:pb-0">
                    {i < STEPS.length - 1 && (
                      <span className={`absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5 rounded ${done ? 'bg-matcha' : 'bg-oat'}`} />
                    )}
                    <span
                      className={`relative grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold transition ${
                        done ? 'bg-matcha text-white' : current ? 'bg-caramel text-white ring-4 ring-caramel/20' : 'bg-oat text-latte'
                      }`}
                    >
                      {done ? '✓' : i + 1}
                      {current && order.status === 'PREPARING' && (
                        <span className="absolute -top-3 left-1/2 h-3 w-1 -translate-x-1/2 animate-steam rounded-full bg-caramel/60" />
                      )}
                    </span>
                    <div className="pt-1">
                      <p className={`font-semibold ${current ? 'text-espresso' : done ? 'text-roast' : 'text-latte'}`}>{s.title}</p>
                      {current && <p className="mt-0.5 text-sm text-mocha">{s.body}</p>}
                    </div>
                  </li>
                )
              })}
            </ol>
          )}
        </div>

        {ready && (
          <div className="animate-pop rounded-[28px] bg-matcha-soft p-5 text-center ring-1 ring-matcha/20">
            <p className="font-display text-xl font-semibold text-matcha">Come grab it while it’s hot ☕</p>
            <p className="mt-1 text-sm text-roast">
              Show <b>#{formatOrderNo(order.orderNo)}</b> at the counter{!order.paid && <> and pay <b>{peso(order.total)}</b> (Cash or GCash)</>}.
            </p>
          </div>
        )}

        {/* Receipt */}
        <div className="rounded-[28px] bg-foam p-5 shadow-soft ring-1 ring-oat sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Order summary</h2>
            <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${order.paid ? 'bg-matcha-soft text-matcha' : 'bg-caramel/15 text-caramel-dark'}`}>
              {order.paid ? 'Paid' : 'Pay at pickup'}
            </span>
          </div>
          <ul className="mt-3 divide-y divide-oat">
            {order.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-3 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="font-semibold">
                    <span className="text-caramel-dark">{i.quantity}×</span> {i.name}
                  </p>
                  {describeLine(i) && <p className="text-xs text-mocha">{describeLine(i)}</p>}
                  {i.note && <p className="text-xs italic text-latte">“{i.note}”</p>}
                </div>
                <span className="shrink-0 font-semibold tabular-nums">{peso(i.unitPrice * i.quantity)}</span>
              </li>
            ))}
          </ul>
          {order.discount > 0 && (
            <div className="flex justify-between border-t border-oat pt-2 text-sm text-matcha">
              <span>Beans reward</span>
              <span>−{peso(order.discount)}</span>
            </div>
          )}
          <div className="mt-1 flex items-baseline justify-between border-t border-oat pt-3">
            <span className="text-sm text-mocha">Total</span>
            <span className="font-display text-2xl font-semibold tabular-nums">{peso(order.total)}</span>
          </div>
          {order.note && <p className="mt-3 rounded-2xl bg-oat/60 px-3 py-2 text-sm text-roast">📝 {order.note}</p>}
        </div>

        {beans !== null && (
          <div className="flex items-center gap-4 rounded-[28px] bg-espresso p-5 text-white shadow-soft">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-caramel text-2xl">🫘</div>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-white/70">
                {order.beansEarned > 0 ? `+${order.beansEarned} beans earned · ` : ''}Your balance
              </p>
              <p className="font-display text-2xl font-semibold">{beans} beans</p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15">
                <div className="h-full rounded-full bg-honey transition-all" style={{ width: `${Math.min(100, ((beans % REDEEM_BEANS) / REDEEM_BEANS) * 100)}%` }} />
              </div>
              <p className="mt-1.5 text-xs text-white/60">
                {beans >= REDEEM_BEANS
                  ? `You can redeem ${peso(REDEEM_VALUE)} off at the counter!`
                  : `${REDEEM_BEANS - beans} more to unlock ${peso(REDEEM_VALUE)} off`}
              </p>
            </div>
          </div>
        )}

        {!ready && !cancelled && order.status !== 'CLAIMED' && (
          <p className="flex items-center justify-center gap-2 text-center text-xs text-latte">
            <CupIcon className="h-4" /> Keep this page open — it updates on its own and chimes when ready.
          </p>
        )}

        <Link
          href="/menu"
          className="flex h-12 items-center justify-center rounded-full bg-white text-sm font-bold text-roast shadow-soft ring-1 ring-oat hover:bg-oat/40"
        >
          Order something else
        </Link>
      </div>
    </div>
  )
}
