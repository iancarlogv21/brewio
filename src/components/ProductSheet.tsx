'use client'

import { useEffect, useState } from 'react'
import ProductImage from './ProductImage'
import {
  SIZES,
  SUGAR_LEVELS,
  addonsFor,
  isDrink,
  lineKey,
  peso,
  unitPrice,
  type CartLine,
  type Product,
} from '../lib/menu'

export default function ProductSheet({
  product,
  onClose,
  onAdd,
  dense = false,
}: {
  product: Product
  onClose: () => void
  onAdd: (line: CartLine) => void
  dense?: boolean
}) {
  const drink = isDrink(product.category)
  const addonOptions = addonsFor(product.category)
  const [size, setSize] = useState<string | null>(drink ? 'Regular' : null)
  const [sugar, setSugar] = useState<string | null>(drink ? '100%' : null)
  const [addons, setAddons] = useState<string[]>([])
  const [note, setNote] = useState('')
  const [qty, setQty] = useState(1)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  const unit = unitPrice(product, size, addons)
  const maxQty = Math.max(1, Math.min(product.stock, 20))

  const add = () => {
    onAdd({
      key: lineKey(product.id, size, addons, sugar, note),
      productId: product.id,
      name: product.name,
      image: product.image,
      size,
      addons,
      sugar,
      note: note.trim(),
      quantity: qty,
      unitPrice: unit,
    })
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal aria-label={product.name}>
      <button aria-label="Close" onClick={onClose} className="absolute inset-0 animate-fade-in bg-espresso/55 backdrop-blur-[2px]" />
      <div className="relative flex max-h-[92dvh] w-full animate-sheet-up flex-col overflow-hidden rounded-t-[28px] bg-foam shadow-lift sm:max-w-lg sm:animate-pop sm:rounded-[28px]">
        {!dense && (
          <div className="relative h-48 shrink-0 sm:h-56">
            <ProductImage src={product.image} alt={product.name} className="h-full w-full" />
            <div className="absolute inset-0 bg-gradient-to-t from-espresso/70 via-transparent to-transparent" />
            <div className="absolute left-1/2 top-2 h-1.5 w-12 -translate-x-1/2 rounded-full bg-white/70 sm:hidden" />
          </div>
        )}
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-espresso shadow-soft backdrop-blur hover:bg-white"
        >
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M5 5l10 10M15 5L5 15" /></svg>
        </button>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-4 pt-5 sm:px-6">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-caramel-dark">{product.category}</p>
          <h2 className="mt-1 pr-10 font-display text-2xl font-semibold leading-tight text-espresso">{product.name}</h2>
          <p className="mt-1 text-sm text-mocha">
            from <span className="font-semibold text-espresso">{peso(product.price)}</span>
            {product.stock <= 10 && <span className="ml-2 rounded-full bg-caramel/15 px-2 py-0.5 text-xs font-semibold text-caramel-dark">Only {product.stock} left</span>}
          </p>

          {drink && (
            <Section title="Size">
              <div className="grid grid-cols-3 gap-2">
                {SIZES.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setSize(s.id)}
                    className={`flex flex-col items-center rounded-2xl border-2 px-2 py-3 text-center transition active:scale-95 ${
                      size === s.id ? 'border-espresso bg-espresso text-white' : 'border-oat bg-white text-espresso hover:border-latte'
                    }`}
                  >
                    <CupSize scale={SIZES.indexOf(s)} active={size === s.id} />
                    <span className="mt-1 text-sm font-bold">{s.id}</span>
                    <span className={`text-[11px] ${size === s.id ? 'text-honey' : 'text-mocha'}`}>
                      {s.label.split('· ')[1]} · {s.price ? `+${peso(s.price)}` : 'base'}
                    </span>
                  </button>
                ))}
              </div>
            </Section>
          )}

          {drink && (
            <Section title="Sweetness">
              <div className="flex gap-1.5 rounded-2xl bg-oat p-1">
                {SUGAR_LEVELS.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSugar(s)}
                    className={`flex-1 rounded-xl py-2 text-xs font-bold transition ${
                      sugar === s ? 'bg-white text-espresso shadow-soft' : 'text-mocha hover:text-espresso'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </Section>
          )}

          {addonOptions.length > 0 && (
            <Section title="Make it extra" hint="Optional">
              <div className="divide-y divide-oat overflow-hidden rounded-2xl border border-oat bg-white">
                {addonOptions.map((a) => {
                  const on = addons.includes(a.id)
                  return (
                    <label key={a.id} className="relative flex cursor-pointer items-center gap-3 px-4 py-3 transition hover:bg-crema">
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => setAddons(on ? addons.filter((x) => x !== a.id) : [...addons, a.id])}
                        className="peer sr-only"
                      />
                      <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 transition peer-focus-visible:ring-2 peer-focus-visible:ring-caramel ${on ? 'border-caramel bg-caramel text-white' : 'border-latte/60'}`}>
                        {on && <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3"><path d="M3 8.5l3 3 7-7" /></svg>}
                      </span>
                      <span className="flex-1 text-sm font-medium text-espresso">{a.label}</span>
                      <span className="text-sm font-semibold text-mocha">+{peso(a.price)}</span>
                    </label>
                  )
                })}
              </div>
            </Section>
          )}

          <Section title="Special request" hint="Optional">
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={140}
              placeholder={drink ? 'e.g. less ice, extra hot' : 'e.g. no onions, sauce on the side'}
              className="w-full rounded-2xl border border-oat bg-white px-4 py-3 text-base text-espresso placeholder:text-latte focus:border-caramel focus:outline-none sm:text-sm"
            />
          </Section>
        </div>

        <div className="flex shrink-0 items-center gap-3 border-t border-oat bg-foam px-5 pb-safe pt-3 sm:px-6 sm:pb-5">
          <div className="flex items-center rounded-full border border-oat bg-white">
            <button onClick={() => setQty(Math.max(1, qty - 1))} className="grid h-11 w-11 place-items-center text-xl font-bold text-espresso disabled:opacity-30" disabled={qty <= 1} aria-label="Decrease quantity">−</button>
            <span className="w-6 text-center text-base font-bold tabular-nums">{qty}</span>
            <button onClick={() => setQty(Math.min(maxQty, qty + 1))} className="grid h-11 w-11 place-items-center text-xl font-bold text-espresso disabled:opacity-30" disabled={qty >= maxQty} aria-label="Increase quantity">+</button>
          </div>
          <button
            onClick={add}
            disabled={product.stock <= 0}
            className="flex h-12 flex-1 items-center justify-between rounded-full bg-caramel px-5 font-bold text-white shadow-soft transition hover:bg-caramel-dark active:scale-[0.98] disabled:bg-latte"
          >
            <span>{product.stock <= 0 ? 'Sold out' : 'Add to bag'}</span>
            <span className="tabular-nums">{peso(unit * qty)}</span>
          </button>
        </div>
      </div>
    </div>
  )
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <div className="mb-2.5 flex items-baseline justify-between">
        <h3 className="text-sm font-bold text-espresso">{title}</h3>
        {hint && <span className="text-xs text-latte">{hint}</span>}
      </div>
      {children}
    </section>
  )
}

function CupSize({ scale, active }: { scale: number; active: boolean }) {
  const h = 18 + scale * 5
  return (
    <svg viewBox="0 0 24 34" style={{ height: h }} className={active ? 'text-honey' : 'text-latte'} aria-hidden>
      <path d="M3 6h18l-2 26H5L3 6Z" fill="currentColor" opacity=".35" />
      <path d="M2 3h20v3H2z" fill="currentColor" />
    </svg>
  )
}
