'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ProductImage, { CupIcon } from '../ProductImage'
import ProductSheet from '../ProductSheet'
import { describeLine, toOrderLines, useCart } from '../useCart'
import { usePersistent } from '../usePersistent'
import { placeOnlineOrder } from '../../app/actions'
import {
  DRINK_CATEGORIES,
  FOOD_PAIRING_CATEGORIES,
  PESOS_PER_BEAN,
  REDEEM_BEANS,
  REDEEM_VALUE,
  beansFor,
  formatOrderNo,
  isDrink,
  lineKey,
  peso,
  unitPrice,
  type Product,
} from '../../lib/menu'

type MenuProduct = Product & { sold: number }

const CATEGORY_ORDER = ['Coffee', 'Frappes & Shakes', 'Other Drinks', 'Cakes', 'Sandwiches', 'Pasta', 'Rice Savories', 'Appetizers & Salads']
const CATEGORY_EMOJI: Record<string, string> = {
  Coffee: '☕',
  'Frappes & Shakes': '🥤',
  'Other Drinks': '🍋',
  Cakes: '🍰',
  Sandwiches: '🥪',
  Pasta: '🍝',
  'Rice Savories': '🍛',
  'Appetizers & Salads': '🍗',
}
const FEATURED_FALLBACK = ['52', '59', '49', '44', '21', '55']
const RECENT_KEY = 'brewio:orders'
const PROFILE_KEY = 'brewio:profile'

export interface RecentOrder {
  id: string
  orderNo: number
  at: number
}

const NO_RECENT: RecentOrder[] = []
const NO_PROFILE: { name?: string; phone?: string } = {}
const PAGE_OPENED_AT = typeof window === 'undefined' ? 0 : Date.now()

export default function CustomerMenu({ products, demo = false }: { products: MenuProduct[]; demo?: boolean }) {
  const router = useRouter()
  const cart = useCart('brewio:bag')
  const [selected, setSelected] = useState<MenuProduct | null>(null)
  const [query, setQuery] = useState('')
  const [activeCat, setActiveCat] = useState<string>('')
  const [bagOpen, setBagOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [recentList] = usePersistent(RECENT_KEY, NO_RECENT)
  const recent = recentList.find((o) => PAGE_OPENED_AT - o.at < 1000 * 60 * 60 * 6) ?? null

  const categories = useMemo(() => {
    const present = new Set(products.map((p) => p.category))
    return [...CATEGORY_ORDER.filter((c) => present.has(c)), ...[...present].filter((c) => !CATEGORY_ORDER.includes(c))]
  }, [products])

  const featured = useMemo(() => {
    const bySales = [...products].filter((p) => p.sold > 0 && p.stock > 0).sort((a, b) => b.sold - a.sold)
    const list = bySales.length >= 4 ? bySales : FEATURED_FALLBACK.map((id) => products.find((p) => p.id === id)).filter(Boolean) as MenuProduct[]
    return list.slice(0, 8)
  }, [products])
  const popularIds = useMemo(() => new Set(featured.slice(0, 6).map((p) => p.id)), [featured])

  const q = query.trim().toLowerCase()
  const visible = useMemo(
    () => (q ? products.filter((p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)) : products),
    [products, q]
  )

  // Scroll-spy for category chips.
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({})
  const chipsRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (q) return
    const obs = new IntersectionObserver(
      (entries) => {
        const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
        if (top) setActiveCat(top.target.getAttribute('data-cat') || '')
      },
      { rootMargin: '-140px 0px -60% 0px' }
    )
    Object.values(sectionRefs.current).forEach((el) => el && obs.observe(el))
    return () => obs.disconnect()
  }, [q, categories])

  useEffect(() => {
    const chip = chipsRef.current?.querySelector<HTMLElement>(`[data-chip="${CSS.escape(activeCat)}"]`)
    chip?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [activeCat])

  const jumpTo = (cat: string) => {
    setQuery('')
    requestAnimationFrame(() => {
      const el = sectionRefs.current[cat]
      if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 128, behavior: 'smooth' })
    })
  }

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(null), 1800)
  }, [])

  const quickAdd = useCallback(
    (p: Product) => {
      if (p.stock <= 0) return
      const drink = isDrink(p.category)
      const size = drink ? 'Regular' : null
      const sugar = drink ? '100%' : null
      cart.add({
        key: lineKey(p.id, size, [], sugar, ''),
        productId: p.id,
        name: p.name,
        image: p.image,
        size,
        sugar,
        addons: [],
        note: '',
        quantity: 1,
        unitPrice: unitPrice(p, size, []),
      })
      showToast(`${p.name} added`)
    },
    [cart, showToast]
  )

  return (
    <div className="min-h-dvh pb-28 lg:pb-0">
      {demo && (
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-honey px-4 py-2 text-center text-xs font-semibold text-espresso">
          <span>☕ Portfolio demo: orders are not real, nothing is charged.</span>
          <Link href="/pos" className="rounded-full bg-espresso px-2.5 py-0.5 text-white hover:bg-roast">
            Open the staff POS →
          </Link>
        </div>
      )}
      <Hero />

      {recent && (
        <div className="mx-auto -mt-6 max-w-7xl px-4 sm:px-6">
          <Link
            href={`/order/${recent.id}`}
            className="relative z-10 flex items-center gap-3 rounded-2xl bg-matcha px-4 py-3 text-white shadow-lift transition hover:brightness-110"
          >
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/70" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white" />
            </span>
            <span className="flex-1 text-sm font-semibold">Track order #{formatOrderNo(recent.orderNo)}</span>
            <span className="text-sm">View →</span>
          </Link>
        </div>
      )}

      <div className="mx-auto max-w-7xl lg:grid lg:grid-cols-[1fr_380px] lg:gap-8 lg:px-6">
        <main className="min-w-0">
          {/* Search + chips */}
          <div className="sticky top-0 z-30 border-b border-oat/80 bg-crema/90 px-4 pb-3 pt-3 backdrop-blur-xl sm:px-6 lg:px-0">
            <div className="relative">
              <svg viewBox="0 0 20 20" className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-latte" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="9" r="6" /><path d="M14 14l4 4" strokeLinecap="round" /></svg>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search lattes, cheesecake, sisig…"
                className="h-12 w-full rounded-full border border-oat bg-white pl-11 pr-4 text-base text-espresso shadow-soft placeholder:text-latte focus:border-caramel focus:outline-none"
              />
            </div>
            <div ref={chipsRef} className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0">
              {categories.map((c) => (
                <button
                  key={c}
                  data-chip={c}
                  onClick={() => jumpTo(c)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition ${
                    activeCat === c && !q ? 'bg-espresso text-white shadow-soft' : 'bg-white text-roast ring-1 ring-oat hover:ring-latte'
                  }`}
                >
                  <span aria-hidden>{CATEGORY_EMOJI[c] ?? '•'}</span>
                  {c}
                </button>
              ))}
            </div>
          </div>

          {!q && featured.length > 0 && (
            <section className="pt-6">
              <div className="flex items-end justify-between px-4 sm:px-6 lg:px-0">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-caramel-dark">Crowd favorites</p>
                  <h2 className="font-display text-2xl font-semibold">Bestsellers</h2>
                </div>
              </div>
              <div className="no-scrollbar mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:px-6 lg:px-0">
                {featured.map((p, i) => (
                  <button
                    key={p.id}
                    onClick={() => setSelected(p)}
                    disabled={p.stock <= 0}
                    className="group relative w-40 shrink-0 snap-start overflow-hidden rounded-3xl bg-espresso text-left shadow-soft sm:w-48"
                  >
                    <ProductImage src={p.image} alt={p.name} className="aspect-[4/5] w-full transition duration-500 group-hover:scale-105" />
                    <div className="absolute inset-0 bg-gradient-to-t from-espresso via-espresso/20 to-transparent" />
                    <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-extrabold text-espresso">#{i + 1}</span>
                    <div className="absolute inset-x-0 bottom-0 p-3">
                      <p className="line-clamp-2 font-display text-base font-semibold leading-tight text-white">{p.name}</p>
                      <p className="mt-1 text-sm font-bold text-honey">{peso(p.price)}</p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          <div className="px-4 sm:px-6 lg:px-0">
            {q && visible.length === 0 && (
              <div className="py-20 text-center text-mocha">
                <CupIcon className="mx-auto h-12 text-latte" />
                <p className="mt-3 font-semibold">Nothing matches “{query}”</p>
                <p className="text-sm">Try another word — or ask our barista for a secret menu item.</p>
              </div>
            )}
            {categories.map((cat) => {
              const items = visible.filter((p) => p.category === cat)
              if (items.length === 0) return null
              return (
                <section
                  key={cat}
                  data-cat={cat}
                  ref={(el) => {
                    sectionRefs.current[cat] = el
                  }}
                  className="scroll-mt-32 pt-8"
                >
                  <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-semibold sm:text-2xl">
                    <span aria-hidden>{CATEGORY_EMOJI[cat]}</span> {cat}
                    <span className="ml-1 text-sm font-normal text-latte">{items.length}</span>
                  </h2>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
                    {items.map((p) => (
                      <ProductCard key={p.id} p={p} popular={popularIds.has(p.id)} onOpen={() => setSelected(p)} onQuickAdd={() => quickAdd(p)} />
                    ))}
                  </div>
                </section>
              )
            })}
          </div>

          <footer className="mt-16 px-4 pb-8 text-center text-xs text-latte sm:px-6 lg:px-0">
            <p>Prices in PHP, VAT inclusive. Earn 1 bean for every {peso(PESOS_PER_BEAN)} — {REDEEM_BEANS} beans = {peso(REDEEM_VALUE)} off.</p>
            <Link href="/pos" className="mt-2 inline-block underline-offset-4 hover:underline">Staff</Link>
          </footer>
        </main>

        {/* Desktop bag */}
        <aside className="hidden lg:block">
          <div className="sticky top-4 mt-4 max-h-[calc(100dvh-2rem)] overflow-hidden rounded-[28px] bg-foam shadow-lift ring-1 ring-oat">
            <Bag cart={cart} products={products} demo={demo} onAddSuggestion={quickAdd} onPlaced={(o) => router.push(`/order/${o.id}`)} />
          </div>
        </aside>
      </div>

      {/* Mobile bag bar */}
      {cart.count > 0 && !bagOpen && (
        <div className="fixed inset-x-0 bottom-0 z-40 px-4 pb-safe lg:hidden">
          <button
            onClick={() => setBagOpen(true)}
            className="flex h-16 w-full animate-pop items-center gap-3 rounded-full bg-espresso pl-2 pr-6 text-white shadow-lift active:scale-[0.98]"
          >
            <span className="grid h-12 w-12 place-items-center rounded-full bg-caramel text-lg font-extrabold tabular-nums">{cart.count}</span>
            <span className="flex-1 text-left font-semibold">View bag</span>
            <span className="font-bold tabular-nums">{peso(cart.subtotal)}</span>
          </button>
        </div>
      )}

      {bagOpen && (
        <div className="fixed inset-0 z-50 flex items-end lg:hidden" role="dialog" aria-modal aria-label="Your bag">
          <button aria-label="Close bag" onClick={() => setBagOpen(false)} className="absolute inset-0 animate-fade-in bg-espresso/55" />
          <div className="relative flex max-h-[94dvh] w-full animate-sheet-up flex-col overflow-hidden rounded-t-[28px] bg-foam">
            <div className="mx-auto mt-2 h-1.5 w-12 rounded-full bg-oat" />
            <Bag
              cart={cart}
              products={products}
              demo={demo}
              onAddSuggestion={quickAdd}
              onClose={() => setBagOpen(false)}
              onPlaced={(o) => router.push(`/order/${o.id}`)}
            />
          </div>
        </div>
      )}

      {selected && (
        <ProductSheet
          product={selected}
          onClose={() => setSelected(null)}
          onAdd={(line) => {
            cart.add(line)
            setSelected(null)
            showToast(`${line.quantity}× ${line.name} added`)
          }}
        />
      )}

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-4 z-[70] flex justify-center px-4">
          <div className="animate-pop rounded-full bg-espresso px-5 py-2.5 text-sm font-semibold text-white shadow-lift">✓ {toast}</div>
        </div>
      )}
    </div>
  )
}

function Hero() {
  return (
    <header className="grain relative overflow-hidden bg-espresso text-white">
      <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-caramel/30 blur-3xl" />
      <div className="absolute -bottom-32 left-10 h-64 w-64 rounded-full bg-mocha/50 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6 sm:pb-16 sm:pt-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="relative grid h-10 w-10 place-items-center rounded-2xl bg-caramel text-espresso">
              <CupIcon className="h-6" />
            </span>
            <span className="font-display text-2xl font-semibold tracking-tight">Brewio</span>
          </div>
          <span className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold ring-1 ring-white/15">
            <span className="h-2 w-2 rounded-full bg-emerald-400" /> Open · 7AM–10PM
          </span>
        </div>
        <div className="mt-10 max-w-xl sm:mt-14">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-honey">San Fernando · Pickup</p>
          <h1 className="mt-3 font-display text-[2.6rem] font-semibold leading-[1.02] tracking-tight sm:text-6xl">
            Order ahead.
            <br />
            <span className="italic text-honey">Skip the line.</span>
          </h1>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/75">
            Handcrafted coffee, thick frappes, cakes and all-day rice meals. Build it your way, we’ll call your number when it’s ready.
          </p>
          <div className="mt-6 flex flex-wrap gap-2 text-xs font-semibold">
            <span className="rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15">⏱ Ready in ~10 min</span>
            <span className="rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15">💵 Pay at pickup · Cash / GCash</span>
            <span className="rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15">🫘 Earn beans every order</span>
          </div>
        </div>
      </div>
    </header>
  )
}

function ProductCard({
  p,
  popular,
  onOpen,
  onQuickAdd,
}: {
  p: MenuProduct
  popular: boolean
  onOpen: () => void
  onQuickAdd: () => void
}) {
  const soldOut = p.stock <= 0
  return (
    <div className={`group relative flex flex-col overflow-hidden rounded-3xl bg-white shadow-soft ring-1 ring-oat/70 transition hover:-translate-y-0.5 hover:shadow-lift ${soldOut ? 'opacity-60' : ''}`}>
      <button onClick={onOpen} disabled={soldOut} className="text-left" aria-label={`Customize ${p.name}`}>
        <div className="relative aspect-square overflow-hidden bg-oat">
          <ProductImage src={p.image} alt={p.name} className="h-full w-full transition duration-500 group-hover:scale-105" />
          {popular && !soldOut && (
            <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-caramel-dark shadow-soft">★ Popular</span>
          )}
          {soldOut && <span className="absolute inset-0 grid place-items-center bg-espresso/50 text-sm font-bold uppercase tracking-widest text-white">Sold out</span>}
          {!soldOut && p.stock <= 5 && (
            <span className="absolute bottom-2 left-2 rounded-full bg-caramel px-2 py-0.5 text-[10px] font-bold text-white">{p.stock} left</span>
          )}
        </div>
        <div className="p-3 pb-12 sm:p-3.5 sm:pb-12">
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-espresso sm:text-[15px]">{p.name}</h3>
        </div>
      </button>
      <div className="absolute inset-x-3 bottom-3 flex items-center justify-between sm:inset-x-3.5">
        <span className="text-sm font-extrabold text-roast sm:text-base">{peso(p.price)}</span>
        <button
          onClick={onQuickAdd}
          disabled={soldOut}
          aria-label={`Quick add ${p.name}`}
          className="grid h-9 w-9 place-items-center rounded-full bg-espresso text-white transition hover:bg-caramel active:scale-90 disabled:bg-latte"
        >
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M10 4v12M4 10h12" /></svg>
        </button>
      </div>
    </div>
  )
}

function Bag({
  cart,
  products,
  demo,
  onAddSuggestion,
  onClose,
  onPlaced,
}: {
  cart: ReturnType<typeof useCart>
  products: MenuProduct[]
  demo: boolean
  onAddSuggestion: (p: Product) => void
  onClose?: () => void
  onPlaced: (o: { id: string; orderNo: number }) => void
}) {
  // Prefill from the last order until the customer types something.
  const [profile, setProfile] = usePersistent(PROFILE_KEY, NO_PROFILE)
  const [recentList, setRecentList] = usePersistent(RECENT_KEY, NO_RECENT)
  const [nameInput, setName] = useState<string | null>(null)
  const [phoneInput, setPhone] = useState<string | null>(null)
  const name = nameInput ?? profile.name ?? ''
  const phone = phoneInput ?? profile.phone ?? ''
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [placing, setPlacing] = useState(false)

  const suggestions = useMemo(() => {
    const inCart = new Set(cart.lines.map((l) => l.productId))
    const cats = new Set(cart.lines.map((l) => products.find((p) => p.id === l.productId)?.category))
    const hasDrink = [...cats].some((c) => c && DRINK_CATEGORIES.includes(c))
    const hasPairing = [...cats].some((c) => c && FOOD_PAIRING_CATEGORIES.includes(c))
    let pool: MenuProduct[]
    if (hasDrink && !hasPairing) pool = products.filter((p) => p.category === 'Cakes')
    else if (!hasDrink) pool = products.filter((p) => DRINK_CATEGORIES.includes(p.category))
    else pool = products
    return pool
      .filter((p) => !inCart.has(p.id) && p.stock > 0)
      .sort((a, b) => b.sold - a.sold || a.price - b.price)
      .slice(0, 6)
  }, [cart.lines, products])
  const suggestTitle = useMemo(() => {
    const cats = cart.lines.map((l) => products.find((p) => p.id === l.productId)?.category)
    const hasDrink = cats.some((c) => c && DRINK_CATEGORIES.includes(c))
    const hasPairing = cats.some((c) => c && FOOD_PAIRING_CATEGORIES.includes(c))
    if (hasDrink && !hasPairing) return 'Perfect with a slice of cake'
    if (!hasDrink) return 'Add something to sip?'
    return 'You might also like'
  }, [cart.lines, products])

  const beans = phone.replace(/\D/g, '').length >= 10 ? beansFor(cart.subtotal) : 0

  const place = async () => {
    setError(null)
    if (!name.trim()) {
      setError('Add a name so we can call you when it’s ready.')
      return
    }
    setPlacing(true)
    const res = await placeOnlineOrder({ lines: toOrderLines(cart.lines), customerName: name, customerPhone: phone, note })
    if (!res.ok) {
      setPlacing(false)
      setError(res.error)
      return
    }
    setProfile({ name: name.trim(), phone: phone.trim() })
    setRecentList([{ id: res.id, orderNo: res.orderNo, at: Date.now() }, ...recentList].slice(0, 10))
    cart.clear()
    onPlaced(res)
  }

  return (
    <div className="flex max-h-[inherit] min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between px-5 pb-3 pt-4">
        <h2 className="font-display text-2xl font-semibold">Your bag</h2>
        {onClose ? (
          <button onClick={onClose} className="rounded-full bg-oat px-3 py-1.5 text-sm font-semibold text-roast">Close</button>
        ) : (
          cart.count > 0 && <span className="rounded-full bg-oat px-3 py-1 text-xs font-bold text-roast">{cart.count} item{cart.count > 1 ? 's' : ''}</span>
        )}
      </div>

      {cart.lines.length === 0 ? (
        <div className="px-5 pb-10 pt-6 text-center">
          <div className="relative mx-auto h-20 w-20 text-latte">
            <CupIcon className="h-20" />
          </div>
          <p className="mt-3 font-semibold text-roast">Your bag is empty</p>
          <p className="mt-1 text-sm text-mocha">Tap any item to customize it, or + to add it as-is.</p>
        </div>
      ) : (
        <>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5">
            <ul className="divide-y divide-oat">
              {cart.lines.map((l) => (
                <li key={l.key} className="flex gap-3 py-3">
                  <ProductImage src={l.image} alt="" className="h-14 w-14 shrink-0 rounded-2xl" />
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-2">
                      <p className="truncate text-sm font-semibold">{l.name}</p>
                      <p className="shrink-0 text-sm font-bold tabular-nums">{peso(l.unitPrice * l.quantity)}</p>
                    </div>
                    {describeLine(l) && <p className="mt-0.5 text-xs text-mocha">{describeLine(l)}</p>}
                    {l.note && <p className="mt-0.5 text-xs italic text-latte">“{l.note}”</p>}
                    <div className="mt-2 flex items-center gap-1">
                      <QtyButton onClick={() => cart.setQty(l.key, l.quantity - 1)} label={l.quantity === 1 ? 'Remove' : 'Decrease'}>
                        {l.quantity === 1 ? '🗑' : '−'}
                      </QtyButton>
                      <span className="w-7 text-center text-sm font-bold tabular-nums">{l.quantity}</span>
                      <QtyButton onClick={() => cart.setQty(l.key, l.quantity + 1)} label="Increase">+</QtyButton>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            {suggestions.length > 0 && (
              <div className="mt-2 rounded-3xl bg-oat/60 p-3">
                <p className="px-1 text-xs font-bold uppercase tracking-[0.12em] text-caramel-dark">{suggestTitle}</p>
                <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
                  {suggestions.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => onAddSuggestion(p)}
                      className="flex w-32 shrink-0 flex-col overflow-hidden rounded-2xl bg-white text-left shadow-soft transition active:scale-95"
                    >
                      <ProductImage src={p.image} alt="" className="h-20 w-full" />
                      <span className="line-clamp-1 px-2 pt-1.5 text-xs font-semibold">{p.name}</span>
                      <span className="flex items-center justify-between px-2 pb-2 text-xs">
                        <b className="text-roast">{peso(p.price)}</b>
                        <span className="rounded-full bg-espresso px-1.5 text-white">+</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-5 space-y-3 pb-4">
              <Field label="Name for pickup" required>
                <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="e.g. Bea" autoComplete="given-name" className="input" />
              </Field>
              <Field label="Mobile number" hint={demo ? 'Demo: any 11 digits work' : 'Optional — earn beans'}>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder={demo ? '0900 000 0000' : '0917 123 4567'}
                  className="input"
                />
              </Field>
              <Field label="Note for the barista" hint="Optional">
                <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="e.g. I’ll be there at 3:30" className="input" />
              </Field>
            </div>
          </div>

          <div className="border-t border-oat bg-foam px-5 pb-safe pt-3 lg:pb-5">
            {beans > 0 && (
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-matcha">🫘 You’ll earn {beans} bean{beans > 1 ? 's' : ''} with this order</p>
            )}
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-mocha">Total · pay at pickup</span>
              <span className="font-display text-3xl font-semibold tabular-nums">{peso(cart.subtotal)}</span>
            </div>
            {error && <p className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{error}</p>}
            <button
              onClick={place}
              disabled={placing}
              className="mt-3 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-caramel text-base font-bold text-white shadow-soft transition hover:bg-caramel-dark active:scale-[0.98] disabled:opacity-70"
            >
              {placing ? 'Sending to the bar…' : 'Place pickup order'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}

function QtyButton({ onClick, label, children }: { onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-label={label} className="grid h-8 w-8 place-items-center rounded-full bg-oat text-sm font-bold text-roast transition hover:bg-latte/30 active:scale-90">
      {children}
    </button>
  )
}

function Field({ label, hint, required, children }: { label: string; hint?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between text-xs font-bold text-roast">
        <span>
          {label}
          {required && <span className="text-caramel"> *</span>}
        </span>
        {hint && <span className="font-medium text-latte">{hint}</span>}
      </span>
      {children}
    </label>
  )
}
