'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { usePersistent } from '../usePersistent'
import { resetDemo, staffLogout } from '../../app/actions'
import { CupIcon } from '../ProductImage'
import { chime } from '../chime'
import Register from './Register'
import Queue from './Queue'
import MenuManager from './MenuManager'
import Sales from './Sales'
import type { OrderView, Product } from '../../lib/menu'

type Tab = 'register' | 'queue' | 'menu' | 'sales'
type MenuProduct = Product & { sold: number }

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'register', label: 'Register', icon: <path d="M4 7h16v12H4zM8 7V4h8v3M8 12h8M8 15h5" /> },
  { id: 'queue', label: 'Queue', icon: <path d="M4 5h16M4 12h16M4 19h10" /> },
  { id: 'menu', label: 'Stock', icon: <path d="M5 4h14v16H5zM9 8h6M9 12h6M9 16h3" /> },
  { id: 'sales', label: 'Sales', icon: <path d="M5 19V11M12 19V5M19 19v-6" /> },
]

export default function POSApp({
  products: initialProducts,
  initialQueue,
  demo = false,
}: {
  products: MenuProduct[]
  initialQueue: OrderView[]
  demo?: boolean
}) {
  const [tab, setTab] = usePersistent<Tab>('brewio:pos-tab', 'queue')
  const [orders, setOrders] = useState(initialQueue)
  const [products, setProducts] = useState(initialProducts)
  const [sound, setSound] = useState(true)
  const [online, setOnline] = useState(true)
  const seen = useRef(new Set(initialQueue.map((o) => o.id)))
  const soundRef = useRef(sound)
  useEffect(() => {
    soundRef.current = sound
  }, [sound])


  const refreshQueue = useCallback(async () => {
    try {
      const res = await fetch('/api/staff/queue', { cache: 'no-store' })
      if (res.status === 401) return window.location.reload()
      if (!res.ok) throw new Error()
      const data = (await res.json()) as { orders: OrderView[] }
      const fresh = data.orders.filter((o) => o.status === 'NEW' && o.source === 'ONLINE' && !seen.current.has(o.id))
      data.orders.forEach((o) => seen.current.add(o.id))
      if (fresh.length && soundRef.current) chime('new')
      setOrders(data.orders)
      setOnline(true)
    } catch {
      setOnline(false)
    }
  }, [])

  const refreshProducts = useCallback(async () => {
    try {
      const res = await fetch('/api/staff/stats', { cache: 'no-store' })
      if (!res.ok) return null
      const data = await res.json()
      setProducts(data.products)
      return data.stats
    } catch {
      return null
    }
  }, [])

  useEffect(() => {
    const id = window.setInterval(refreshQueue, 3000)
    return () => window.clearInterval(id)
  }, [refreshQueue])

  const newCount = orders.filter((o) => o.status === 'NEW').length
  const activeCount = orders.filter((o) => ['NEW', 'PREPARING', 'READY'].includes(o.status)).length

  return (
    <div className="flex h-dvh flex-col bg-crema">
      <header className="z-30 flex h-14 shrink-0 items-center gap-3 bg-espresso px-3 text-white sm:h-16 sm:px-5">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-caramel text-espresso">
          <CupIcon className="h-5" />
        </span>
        <div className="leading-tight">
          <p className="font-display text-lg font-semibold">Brewio</p>
          <p className="hidden text-[11px] text-white/50 sm:block">Counter · San Fernando</p>
        </div>

        <nav className="ml-4 hidden gap-1 rounded-full bg-white/10 p-1 md:flex">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`relative flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition ${tab === t.id ? 'bg-white text-espresso' : 'text-white/70 hover:text-white'}`}
            >
              {t.label}
              {t.id === 'queue' && activeCount > 0 && (
                <span className={`rounded-full px-1.5 text-[11px] font-bold ${newCount ? 'bg-caramel text-white' : 'bg-white/20'}`}>{activeCount}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <span className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold sm:flex ${online ? 'bg-emerald-400/15 text-emerald-300' : 'bg-red-400/20 text-red-200'}`}>
            <span className={`h-2 w-2 rounded-full ${online ? 'animate-pulse bg-emerald-400' : 'bg-red-400'}`} />
            {online ? 'Live' : 'Offline'}
          </span>
          <Clock />
          <button
            onClick={() => {
              setSound(!sound)
              if (!sound) chime('new')
            }}
            className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20"
            aria-label={sound ? 'Mute new-order chime' : 'Unmute new-order chime'}
            title={sound ? 'Chime on' : 'Chime off'}
          >
            {sound ? '🔔' : '🔕'}
          </button>
          <Link href="/pos/qr" className="hidden h-9 items-center rounded-full bg-white/10 px-3 text-xs font-semibold hover:bg-white/20 sm:flex">
            QR poster
          </Link>
          {demo && (
            <button
              onClick={async () => {
                if (!window.confirm('Reset the demo? This clears all orders and restocks the menu.')) return
                await resetDemo()
                await Promise.all([refreshQueue(), refreshProducts()])
              }}
              className="h-9 rounded-full bg-honey px-3 text-xs font-bold text-espresso hover:brightness-105"
            >
              Reset demo
            </button>
          )}
          <Link href="/menu" className="hidden h-9 items-center rounded-full bg-white/10 px-3 text-xs font-semibold hover:bg-white/20 sm:flex">
            Menu
          </Link>
          <form action={staffLogout}>
            <button className="h-9 rounded-full bg-white/10 px-3 text-xs font-semibold hover:bg-white/20">Lock</button>
          </form>
        </div>
      </header>

      <div className="min-h-0 flex-1">
        {tab === 'register' && <Register products={products} onPlaced={() => { refreshQueue(); refreshProducts() }} />}
        {tab === 'queue' && <Queue orders={orders} onChanged={refreshQueue} />}
        {tab === 'menu' && <MenuManager products={products} onChanged={refreshProducts} />}
        {tab === 'sales' && <Sales load={refreshProducts} />}
      </div>

      {/* Mobile tab bar */}
      <nav className="z-30 grid shrink-0 grid-cols-4 border-t border-oat bg-foam pb-safe pt-1 md:hidden">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`relative flex flex-col items-center gap-0.5 py-1.5 text-[11px] font-semibold ${tab === t.id ? 'text-caramel-dark' : 'text-latte'}`}
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {t.icon}
            </svg>
            {t.label}
            {t.id === 'queue' && activeCount > 0 && (
              <span className={`absolute right-[calc(50%-22px)] top-0 min-w-5 rounded-full px-1 text-[10px] font-bold text-white ${newCount ? 'bg-caramel' : 'bg-mocha'}`}>{activeCount}</span>
            )}
          </button>
        ))}
      </nav>
    </div>
  )
}

const subscribeMinute = (cb: () => void) => {
  const id = window.setInterval(cb, 10000)
  return () => window.clearInterval(id)
}

function Clock() {
  const minute = useSyncExternalStore(subscribeMinute, () => Math.floor(Date.now() / 60000), () => 0)
  if (!minute) return null
  return (
    <span className="hidden text-sm font-semibold tabular-nums text-white/80 lg:block">
      {new Date(minute * 60000).toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })}
    </span>
  )
}
