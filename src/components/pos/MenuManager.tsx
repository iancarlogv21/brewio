'use client'

import { useState } from 'react'
import ProductImage from '../ProductImage'
import { setStock } from '../../app/actions'
import { peso, type Product } from '../../lib/menu'

export default function MenuManager({ products, onChanged }: { products: (Product & { sold: number })[]; onChanged: () => void }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'all' | 'low' | 'out'>('all')
  const [draft, setDraft] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState<string | null>(null)

  const q = query.trim().toLowerCase()
  const list = products.filter(
    (p) =>
      (!q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)) &&
      (filter === 'all' || (filter === 'low' ? p.stock > 0 && p.stock <= 10 : p.stock <= 0))
  )
  const lowCount = products.filter((p) => p.stock > 0 && p.stock <= 10).length
  const outCount = products.filter((p) => p.stock <= 0).length

  const save = async (id: string, value: number) => {
    setSaving(id)
    await setStock(id, value)
    setDraft((d) => {
      const next = { ...d }
      delete next[id]
      return next
    })
    setSaving(null)
    onChanged()
  }

  return (
    <div className="h-full overflow-y-auto p-3 pb-24 sm:p-5 md:pb-5">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-auto font-display text-2xl font-semibold">Stock & availability</h2>
          <div className="flex gap-1 rounded-full bg-oat p-1 text-xs font-bold">
            {([['all', 'All'], ['low', `Low · ${lowCount}`], ['out', `Sold out · ${outCount}`]] as const).map(([k, label]) => (
              <button key={k} onClick={() => setFilter(k)} className={`rounded-full px-3 py-1.5 ${filter === k ? 'bg-white shadow-soft' : 'text-mocha'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search menu…" className="input mt-3 !h-11 !rounded-full" />
        <p className="mt-2 text-xs text-mocha">Sold-out items show as unavailable on the customer menu right away.</p>

        <ul className="mt-4 divide-y divide-oat overflow-hidden rounded-3xl bg-white shadow-soft ring-1 ring-oat">
          {list.map((p) => {
            const value = draft[p.id] ?? String(p.stock)
            const dirty = draft[p.id] !== undefined && Number(draft[p.id]) !== p.stock
            return (
              <li key={p.id} className={`flex flex-wrap items-center gap-3 px-3 py-2.5 sm:flex-nowrap sm:px-4 ${saving === p.id ? 'opacity-50' : ''}`}>
                <ProductImage src={p.image} alt="" className="h-11 w-11 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{p.name}</p>
                  <p className="text-xs text-mocha">{p.category} · {peso(p.price)} · {p.sold} sold</p>
                </div>
                <div className="flex w-full items-center gap-1.5 sm:w-auto">
                  <span className={`mr-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${p.stock <= 0 ? 'bg-red-100 text-red-700' : p.stock <= 10 ? 'bg-caramel/15 text-caramel-dark' : 'bg-matcha-soft text-matcha'}`}>
                    {p.stock <= 0 ? 'Sold out' : p.stock <= 10 ? 'Low' : 'In stock'}
                  </span>
                  <input
                    value={value}
                    onChange={(e) => setDraft({ ...draft, [p.id]: e.target.value.replace(/\D/g, '') })}
                    onKeyDown={(e) => e.key === 'Enter' && dirty && save(p.id, Number(value))}
                    inputMode="numeric"
                    aria-label={`Stock for ${p.name}`}
                    className="input !h-9 !w-16 !rounded-xl !px-2 text-center"
                  />
                  {dirty ? (
                    <button onClick={() => save(p.id, Number(value))} className="h-9 rounded-xl bg-espresso px-3 text-xs font-bold text-white">Save</button>
                  ) : (
                    <>
                      <button onClick={() => save(p.id, p.stock + 10)} className="h-9 rounded-xl bg-oat px-2.5 text-xs font-bold">+10</button>
                      {p.stock > 0 ? (
                        <button onClick={() => save(p.id, 0)} className="h-9 rounded-xl bg-red-50 px-2.5 text-xs font-bold text-red-700">86 it</button>
                      ) : (
                        <button onClick={() => save(p.id, 30)} className="h-9 rounded-xl bg-matcha px-2.5 text-xs font-bold text-white">Restock</button>
                      )}
                    </>
                  )}
                </div>
              </li>
            )
          })}
          {list.length === 0 && <li className="py-10 text-center text-sm text-latte">No items match.</li>}
        </ul>
      </div>
    </div>
  )
}
