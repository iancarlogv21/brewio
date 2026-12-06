'use client'

import { useMemo, useState } from 'react'
import ProductImage from '../ProductImage'
import ProductSheet from '../ProductSheet'
import { describeLine, toOrderLines, useCart } from '../useCart'
import { lookupLoyalty, placeWalkInOrder } from '../../app/actions'
import {
  REDEEM_BEANS,
  REDEEM_VALUE,
  addonsFor,
  beansFor,
  formatOrderNo,
  isDrink,
  lineKey,
  peso,
  unitPrice,
  type Product,
} from '../../lib/menu'

type Pay = 'CASH' | 'GCASH' | 'CARD'
type MenuProduct = Product & { sold: number }

export default function Register({ products, onPlaced }: { products: MenuProduct[]; onPlaced: () => void }) {
  const cart = useCart()
  const [cat, setCat] = useState('All')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<Product | null>(null)
  const [ticketOpen, setTicketOpen] = useState(false)
  const [done, setDone] = useState<{ orderNo: number; change: number; total: number } | null>(null)

  const categories = useMemo(() => ['All', ...new Set(products.map((p) => p.category))], [products])
  const q = query.trim().toLowerCase()
  const list = products.filter((p) => (cat === 'All' || p.category === cat) && (!q || p.name.toLowerCase().includes(q)))

  const quickAdd = (p: Product) => {
    if (p.stock <= 0) return
    const drink = isDrink(p.category)
    const size = drink ? 'Regular' : null
    const sugar = drink ? '100%' : null
    const inCart = cart.lines.filter((l) => l.productId === p.id).reduce((s, l) => s + l.quantity, 0)
    if (inCart >= p.stock) return
    cart.add({ key: lineKey(p.id, size, [], sugar, ''), productId: p.id, name: p.name, image: p.image, size, sugar, addons: [], note: '', quantity: 1, unitPrice: unitPrice(p, size, []) })
  }

  const open = (p: Product) => {
    if (p.stock <= 0) return
    if (!isDrink(p.category) && addonsFor(p.category).length === 0) quickAdd(p)
    else setSelected(p)
  }

  return (
    <div className="flex h-full">
      <section className="flex min-w-0 flex-1 flex-col">
        <div className="shrink-0 space-y-2 border-b border-oat bg-crema px-3 py-3 sm:px-5">
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search item…" className="input !h-11 !rounded-full" />
          <div className="no-scrollbar -mx-3 flex gap-1.5 overflow-x-auto px-3 sm:-mx-5 sm:px-5">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${cat === c ? 'bg-espresso text-white' : 'bg-white text-roast ring-1 ring-oat'}`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-3 pb-28 sm:p-5 lg:pb-5">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {list.map((p) => {
              const out = p.stock <= 0
              return (
                <div key={p.id} className={`relative overflow-hidden rounded-2xl bg-white shadow-soft ring-1 ring-oat/70 ${out ? 'opacity-50' : ''}`}>
                  <button onClick={() => open(p)} disabled={out} className="flex w-full items-center gap-2.5 p-2 text-left transition active:scale-[0.98]">
                    <ProductImage src={p.image} alt="" className="h-14 w-14 shrink-0 rounded-xl" />
                    <div className="min-w-0 pr-7">
                      <p className="line-clamp-2 text-[13px] font-semibold leading-tight">{p.name}</p>
                      <p className="mt-1 text-sm font-bold text-roast">{peso(p.price)}</p>
                      <p className={`text-[11px] ${p.stock <= 5 ? 'font-bold text-caramel-dark' : 'text-latte'}`}>{out ? 'Sold out' : `${p.stock} left`}</p>
                    </div>
                  </button>
                  {!out && (
                    <button
                      onClick={() => quickAdd(p)}
                      aria-label={`Quick add ${p.name}`}
                      className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-oat text-sm font-bold text-roast hover:bg-caramel hover:text-white"
                    >
                      +
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Ticket: side panel on large screens, sheet on small */}
      <aside className="hidden w-[380px] shrink-0 border-l border-oat bg-foam lg:flex">
        <Ticket cart={cart} onDone={(d) => { setDone(d); onPlaced() }} />
      </aside>

      {cart.count > 0 && !ticketOpen && (
        <div className="fixed inset-x-0 bottom-[68px] z-20 px-3 md:bottom-3 lg:hidden">
          <button onClick={() => setTicketOpen(true)} className="flex h-14 w-full items-center gap-3 rounded-full bg-espresso pl-2 pr-5 text-white shadow-lift">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-caramel font-bold">{cart.count}</span>
            <span className="flex-1 text-left font-semibold">Review & charge</span>
            <span className="font-bold tabular-nums">{peso(cart.subtotal)}</span>
          </button>
        </div>
      )}
      {ticketOpen && (
        <div className="fixed inset-0 z-50 flex items-end lg:hidden">
          <button aria-label="Close" onClick={() => setTicketOpen(false)} className="absolute inset-0 animate-fade-in bg-espresso/55" />
          <div className="relative flex h-[92dvh] w-full animate-sheet-up flex-col overflow-hidden rounded-t-[28px] bg-foam">
            <Ticket cart={cart} onClose={() => setTicketOpen(false)} onDone={(d) => { setDone(d); setTicketOpen(false); onPlaced() }} />
          </div>
        </div>
      )}

      {selected && (
        <ProductSheet
          dense
          product={selected}
          onClose={() => setSelected(null)}
          onAdd={(line) => {
            cart.add(line)
            setSelected(null)
          }}
        />
      )}

      {done && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-espresso/60 p-4">
          <div className="w-full max-w-sm animate-pop rounded-[28px] bg-foam p-6 text-center shadow-lift">
            <p className="text-sm font-semibold text-matcha">✓ Order sent to the bar</p>
            <p className="mt-2 font-display text-7xl font-semibold tabular-nums">#{formatOrderNo(done.orderNo)}</p>
            <p className="mt-2 text-sm text-mocha">Total {peso(done.total)}</p>
            {done.change > 0 && (
              <div className="mt-4 rounded-2xl bg-matcha-soft py-3">
                <p className="text-xs font-bold uppercase tracking-wider text-matcha">Change</p>
                <p className="font-display text-4xl font-semibold text-matcha tabular-nums">{peso(done.change)}</p>
              </div>
            )}
            <button autoFocus onClick={() => setDone(null)} className="mt-5 h-12 w-full rounded-full bg-espresso font-bold text-white">
              Next customer
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function Ticket({
  cart,
  onClose,
  onDone,
}: {
  cart: ReturnType<typeof useCart>
  onClose?: () => void
  onDone: (d: { orderNo: number; change: number; total: number }) => void
}) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [member, setMember] = useState<{ name: string | null; points: number } | null | undefined>(undefined)
  const [redeem, setRedeem] = useState(false)
  const [pay, setPay] = useState<Pay>('CASH')
  const [tendered, setTendered] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const discount = redeem ? Math.min(REDEEM_VALUE, cart.subtotal) : 0
  const total = cart.subtotal - discount
  const cash = Number(tendered) || 0
  const change = pay === 'CASH' && cash >= total ? cash - total : 0
  const short = pay === 'CASH' && tendered !== '' && cash < total

  const quickCash = useMemo(() => {
    const opts = new Set<number>([total])
    for (const bill of [100, 200, 500, 1000]) if (bill > total) opts.add(Math.ceil(total / bill) * bill)
    return [...opts].sort((a, b) => a - b).slice(0, 4)
  }, [total])

  const check = async () => {
    setError(null)
    const res = await lookupLoyalty(phone)
    setMember(res)
    if (!res) setRedeem(false)
  }

  const reset = () => {
    cart.clear()
    setName('')
    setPhone('')
    setMember(undefined)
    setRedeem(false)
    setTendered('')
    setPay('CASH')
  }

  const charge = async () => {
    if (short) return setError('Cash tendered is less than the total.')
    setBusy(true)
    setError(null)
    const res = await placeWalkInOrder({
      lines: toOrderLines(cart.lines),
      customerName: name,
      customerPhone: phone,
      paymentMethod: pay,
      redeem,
    })
    setBusy(false)
    if (!res.ok) return setError(res.error)
    onDone({ orderNo: res.orderNo, change, total })
    reset()
  }

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col">
      <div className="flex items-center justify-between px-4 pb-2 pt-4">
        <h2 className="font-display text-xl font-semibold">Walk-in ticket</h2>
        <div className="flex gap-2">
          {cart.count > 0 && <button onClick={reset} className="rounded-full px-3 py-1.5 text-xs font-semibold text-mocha hover:bg-oat">Clear</button>}
          {onClose && <button onClick={onClose} className="rounded-full bg-oat px-3 py-1.5 text-xs font-semibold">Close</button>}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4">
        {cart.lines.length === 0 ? (
          <p className="py-16 text-center text-sm text-latte">Tap items to start a ticket.</p>
        ) : (
          <ul className="divide-y divide-oat">
            {cart.lines.map((l) => (
              <li key={l.key} className="flex items-start gap-2 py-2.5">
                <div className="flex items-center rounded-full bg-oat">
                  <button onClick={() => cart.setQty(l.key, l.quantity - 1)} className="h-8 w-8 font-bold" aria-label="Decrease">−</button>
                  <span className="w-5 text-center text-sm font-bold tabular-nums">{l.quantity}</span>
                  <button onClick={() => cart.setQty(l.key, l.quantity + 1)} className="h-8 w-8 font-bold" aria-label="Increase">+</button>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold leading-tight">{l.name}</p>
                  {describeLine(l) && <p className="text-xs text-mocha">{describeLine(l)}</p>}
                  {l.note && <p className="text-xs italic text-latte">“{l.note}”</p>}
                </div>
                <span className="text-sm font-bold tabular-nums">{peso(l.unitPrice * l.quantity)}</span>
              </li>
            ))}
          </ul>
        )}

        {cart.lines.length > 0 && (
          <div className="space-y-3 py-4">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Customer name (for calling)" className="input !h-11" />
            <div className="flex gap-2">
              <input
                value={phone}
                onChange={(e) => { setPhone(e.target.value); setMember(undefined); setRedeem(false) }}
                inputMode="tel"
                placeholder="Beans member mobile"
                className="input !h-11 flex-1"
              />
              <button onClick={check} disabled={phone.replace(/\D/g, '').length < 10} className="rounded-2xl bg-oat px-4 text-sm font-semibold disabled:opacity-40">
                Check
              </button>
            </div>
            {member === null && <p className="text-xs text-mocha">New member — they’ll earn {beansFor(total)} beans with this order.</p>}
            {member && (
              <div className="flex items-center justify-between rounded-2xl bg-espresso px-3 py-2.5 text-white">
                <div className="text-sm">
                  <p className="font-semibold">🫘 {member.name ?? 'Member'} · {member.points} beans</p>
                  <p className="text-xs text-white/60">+{beansFor(total)} after this order</p>
                </div>
                <button
                  disabled={member.points < REDEEM_BEANS}
                  onClick={() => setRedeem(!redeem)}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold ${redeem ? 'bg-honey text-espresso' : 'bg-white/15'} disabled:opacity-40`}
                >
                  {redeem ? '✓ Redeeming' : `Redeem ${peso(REDEEM_VALUE)}`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {cart.lines.length > 0 && (
        <div className="shrink-0 space-y-3 border-t border-oat px-4 pb-safe pt-3 lg:pb-4">
          <div className="grid grid-cols-3 gap-1 rounded-2xl bg-oat p-1">
            {(['CASH', 'GCASH', 'CARD'] as Pay[]).map((m) => (
              <button key={m} onClick={() => setPay(m)} className={`rounded-xl py-2 text-sm font-bold ${pay === m ? 'bg-white shadow-soft' : 'text-mocha'}`}>
                {m === 'CASH' ? '💵 Cash' : m === 'GCASH' ? '📱 GCash' : '💳 Card'}
              </button>
            ))}
          </div>
          {pay === 'CASH' && (
            <div>
              <div className="flex gap-1.5">
                {quickCash.map((v) => (
                  <button key={v} onClick={() => setTendered(String(v))} className={`flex-1 rounded-xl py-2 text-xs font-bold ring-1 ${Number(tendered) === v ? 'bg-espresso text-white ring-espresso' : 'bg-white ring-oat'}`}>
                    {v === total ? 'Exact' : peso(v)}
                  </button>
                ))}
              </div>
              <input value={tendered} onChange={(e) => setTendered(e.target.value.replace(/[^\d.]/g, ''))} inputMode="decimal" placeholder="Cash received" className="input mt-2 !h-11" />
            </div>
          )}
          <div className="space-y-0.5 text-sm">
            {discount > 0 && (
              <div className="flex justify-between text-matcha"><span>Beans reward</span><span>−{peso(discount)}</span></div>
            )}
            {change > 0 && (
              <div className="flex justify-between font-semibold text-matcha"><span>Change</span><span className="tabular-nums">{peso(change)}</span></div>
            )}
          </div>
          {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <button
            onClick={charge}
            disabled={busy || short}
            className="flex h-14 w-full items-center justify-between rounded-full bg-caramel px-6 text-base font-bold text-white shadow-soft hover:bg-caramel-dark disabled:opacity-50"
          >
            <span>{busy ? 'Charging…' : 'Charge'}</span>
            <span className="tabular-nums">{peso(total)}</span>
          </button>
        </div>
      )}
    </div>
  )
}
