'use client'

import { useEffect, useState } from 'react'
import { updateOrderStatus } from '../../app/actions'
import { describeLine } from '../useCart'
import { STATUS_LABEL, formatOrderNo, peso, type OrderStatus, type OrderView } from '../../lib/menu'

type Pay = 'CASH' | 'GCASH' | 'CARD'

const COLUMNS: { key: string; title: string; statuses: OrderStatus[]; tone: string; dot: string }[] = [
  { key: 'NEW', title: 'New', statuses: ['NEW'], tone: 'bg-caramel/10', dot: 'bg-caramel' },
  { key: 'PREPARING', title: 'Preparing', statuses: ['PREPARING'], tone: 'bg-sky-100/70', dot: 'bg-sky-500' },
  { key: 'READY', title: 'Ready', statuses: ['READY'], tone: 'bg-matcha-soft', dot: 'bg-matcha' },
  { key: 'DONE', title: 'Claimed', statuses: ['CLAIMED', 'CANCELLED'], tone: 'bg-oat/60', dot: 'bg-latte' },
]

export default function Queue({ orders, onChanged }: { orders: OrderView[]; onChanged: () => void }) {
  const [source, setSource] = useState<'ALL' | 'ONLINE' | 'WALKIN'>('ALL')
  const [mobileCol, setMobileCol] = useState('NEW')
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const now = useNow()

  const filtered = orders.filter((o) => source === 'ALL' || o.source === source)

  const move = async (o: OrderView, status: OrderStatus, pay?: Pay) => {
    if (status === 'CANCELLED' && !window.confirm(`Cancel order #${formatOrderNo(o.orderNo)}? Stock will be returned.`)) return
    setBusy(o.id)
    setError(null)
    const res = await updateOrderStatus(o.id, status, pay)
    setBusy(null)
    if (!res.ok) setError(res.error)
    onChanged()
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 flex-wrap items-center gap-2 px-3 pt-3 sm:px-5">
        <div className="flex gap-1 rounded-full bg-oat p-1">
          {(['ALL', 'ONLINE', 'WALKIN'] as const).map((s) => (
            <button key={s} onClick={() => setSource(s)} className={`rounded-full px-3 py-1.5 text-xs font-bold ${source === s ? 'bg-white shadow-soft' : 'text-mocha'}`}>
              {s === 'ALL' ? 'All' : s === 'ONLINE' ? '📱 Online' : '🚶 Walk-in'}
            </button>
          ))}
        </div>
        {error && <p className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">{error}</p>}
      </div>

      {/* Mobile column switcher */}
      <div className="grid shrink-0 grid-cols-4 gap-1 px-3 pt-3 md:hidden">
        {COLUMNS.map((c) => {
          const n = filtered.filter((o) => c.statuses.includes(o.status)).length
          return (
            <button key={c.key} onClick={() => setMobileCol(c.key)} className={`rounded-xl py-2 text-xs font-bold ${mobileCol === c.key ? 'bg-espresso text-white' : 'bg-white text-roast ring-1 ring-oat'}`}>
              {c.title} <span className="opacity-70">{n}</span>
            </button>
          )
        })}
      </div>

      <div className="grid min-h-0 flex-1 gap-3 overflow-hidden p-3 sm:p-5 md:grid-cols-4">
        {COLUMNS.map((c) => {
          const list = filtered.filter((o) => c.statuses.includes(o.status))
          return (
            <section key={c.key} className={`min-h-0 flex-col overflow-hidden rounded-3xl ${c.tone} ${mobileCol === c.key ? 'flex' : 'hidden md:flex'}`}>
              <h2 className="flex shrink-0 items-center gap-2 px-4 pb-2 pt-3 text-sm font-bold">
                <span className={`h-2.5 w-2.5 rounded-full ${c.dot}`} />
                {c.title}
                <span className="ml-auto rounded-full bg-white/70 px-2 text-xs">{list.length}</span>
              </h2>
              <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-2.5 pb-24 md:pb-3">
                {list.length === 0 && <p className="py-10 text-center text-xs text-latte">Nothing here</p>}
                {list.map((o) => (
                  <OrderCard key={o.id} o={o} now={now} busy={busy === o.id} onMove={move} />
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}

function OrderCard({
  o,
  now,
  busy,
  onMove,
}: {
  o: OrderView
  now: number
  busy: boolean
  onMove: (o: OrderView, s: OrderStatus, pay?: Pay) => void
}) {
  const [paying, setPaying] = useState(false)
  const mins = Math.max(0, Math.floor((now - new Date(o.createdAt).getTime()) / 60000))
  const active = ['NEW', 'PREPARING', 'READY'].includes(o.status)
  const late = active && o.status !== 'READY' && mins >= 10
  const warn = active && o.status !== 'READY' && mins >= 6
  const count = o.items.reduce((s, i) => s + i.quantity, 0)

  return (
    <article className={`rounded-2xl bg-white p-3 shadow-soft ring-1 transition ${late ? 'ring-2 ring-red-400' : 'ring-oat/70'} ${busy ? 'opacity-60' : ''} ${o.status === 'CANCELLED' ? 'opacity-60' : ''}`}>
      <header className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-display text-2xl font-semibold leading-none tabular-nums">#{formatOrderNo(o.orderNo)}</p>
          <p className="mt-1 truncate text-sm font-semibold text-roast">{o.customerName || 'Walk-in guest'}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${o.source === 'ONLINE' ? 'bg-espresso text-white' : 'bg-oat text-roast'}`}>
            {o.source === 'ONLINE' ? 'Online' : 'Walk-in'}
          </span>
          {active ? (
            <span className={`text-xs font-bold tabular-nums ${late ? 'text-red-600' : warn ? 'text-caramel-dark' : 'text-latte'}`}>⏱ {mins}m</span>
          ) : (
            <span className="text-xs font-semibold text-latte">{STATUS_LABEL[o.status]}</span>
          )}
        </div>
      </header>

      <ul className="mt-2.5 space-y-1.5 border-t border-dashed border-oat pt-2.5">
        {o.items.map((i) => (
          <li key={i.id} className="text-sm leading-tight">
            <span className="font-bold text-caramel-dark">{i.quantity}×</span> <span className="font-semibold">{i.name}</span>
            {describeLine(i) && <p className="pl-5 text-xs text-mocha">{describeLine(i)}</p>}
            {i.note && <p className="pl-5 text-xs font-semibold italic text-red-700">“{i.note}”</p>}
          </li>
        ))}
      </ul>
      {o.note && <p className="mt-2 rounded-lg bg-honey/30 px-2 py-1 text-xs">📝 {o.note}</p>}

      <footer className="mt-2.5 flex items-center justify-between text-xs">
        <span className="text-mocha">{count} item{count > 1 ? 's' : ''} · <b className="text-espresso">{peso(o.total)}</b></span>
        <span className={`rounded-full px-2 py-0.5 font-bold ${o.paid ? 'bg-matcha-soft text-matcha' : 'bg-caramel/15 text-caramel-dark'}`}>
          {o.paid ? `Paid · ${o.paymentMethod === 'GCASH' ? 'GCash' : o.paymentMethod.toLowerCase()}` : 'Unpaid'}
        </span>
      </footer>

      {paying ? (
        <div className="mt-2.5 rounded-xl bg-oat/60 p-2">
          <p className="mb-1.5 text-center text-xs font-semibold">Collect {peso(o.total)} via</p>
          <div className="grid grid-cols-3 gap-1">
            {(['CASH', 'GCASH', 'CARD'] as Pay[]).map((m) => (
              <button key={m} disabled={busy} onClick={() => onMove(o, 'CLAIMED', m)} className="rounded-lg bg-white py-2 text-xs font-bold shadow-soft hover:bg-espresso hover:text-white">
                {m === 'GCASH' ? 'GCash' : m[0] + m.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
          <button onClick={() => setPaying(false)} className="mt-1 w-full py-1 text-xs text-mocha">Back</button>
        </div>
      ) : (
        <div className="mt-2.5 flex gap-1.5">
          {o.status === 'NEW' && (
            <>
              <ActionButton onClick={() => onMove(o, 'CANCELLED')} disabled={busy} variant="ghost">Cancel</ActionButton>
              <ActionButton onClick={() => onMove(o, 'PREPARING')} disabled={busy}>Start making</ActionButton>
            </>
          )}
          {o.status === 'PREPARING' && (
            <>
              <ActionButton onClick={() => onMove(o, 'NEW')} disabled={busy} variant="ghost">↩</ActionButton>
              <ActionButton onClick={() => onMove(o, 'READY')} disabled={busy} variant="green">Mark ready</ActionButton>
            </>
          )}
          {o.status === 'READY' && (
            <>
              <ActionButton onClick={() => onMove(o, 'PREPARING')} disabled={busy} variant="ghost">↩</ActionButton>
              <ActionButton onClick={() => (o.paid ? onMove(o, 'CLAIMED') : setPaying(true))} disabled={busy}>
                {o.paid ? 'Hand over' : `Collect ${peso(o.total)}`}
              </ActionButton>
            </>
          )}
          {o.status === 'CLAIMED' && (
            <ActionButton onClick={() => onMove(o, 'READY')} disabled={busy} variant="ghost">Undo claim</ActionButton>
          )}
        </div>
      )}
    </article>
  )
}

function ActionButton({
  children,
  onClick,
  disabled,
  variant = 'dark',
}: {
  children: React.ReactNode
  onClick: () => void
  disabled?: boolean
  variant?: 'dark' | 'green' | 'ghost'
}) {
  const styles = {
    dark: 'flex-1 bg-espresso text-white hover:bg-roast',
    green: 'flex-1 bg-matcha text-white hover:brightness-110',
    ghost: 'bg-oat px-3 text-roast hover:bg-latte/30',
  }[variant]
  return (
    <button onClick={onClick} disabled={disabled} className={`h-10 rounded-xl text-sm font-bold transition active:scale-95 disabled:opacity-50 ${styles}`}>
      {children}
    </button>
  )
}

function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 20000)
    return () => window.clearInterval(id)
  }, [])
  return now
}
