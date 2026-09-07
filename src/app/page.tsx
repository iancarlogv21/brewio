import { db } from '../lib/db'
import POSClient from '../components/POSClient'

interface DbProduct {
  id: string | number
  name: string
  price: number
  category: string
  stock: number
  image?: string | null
}

export default function POSPage() {
  let products = []
  try {
    const rawProducts = db.prepare('SELECT * FROM Product').all() as DbProduct[]
    products = rawProducts.map((p) => ({
      id: String(p.id),
      name: String(p.name),
      price: Number(p.price),
      category: String(p.category),
      stock: Number(p.stock),
      image: p.image ? String(p.image) : null,
    }))
  } catch (e) {
    console.error(e)
    products = [
      { id: '1', name: 'Caramel Macchiato', price: 150, category: 'Coffee', stock: 50, image: 'https://images.unsplash.com/photo-1485808191679-5f86510681a2?auto=format&fit=crop&w=500&q=80' },
      { id: '2', name: 'Spanish Latte', price: 140, category: 'Coffee', stock: 40, image: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=500&q=80' },
      { id: '3', name: 'Matcha Green Tea', price: 160, category: 'Non-Coffee', stock: 30, image: 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?auto=format&fit=crop&w=500&q=80' },
      { id: '4', name: 'Dark Chocolate Frappe', price: 180, category: 'Blended', stock: 25, image: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=500&q=80' },
    ]
  }

  return (
    <main className="min-h-screen bg-[#F3F1E5] flex flex-col">
      {/* Pinned Top Header */}
      <header className="sticky top-0 z-50 bg-[#006241] text-white px-6 py-3.5 flex justify-between items-center shadow-md backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-white text-[#006241] flex items-center justify-center font-bold text-lg shadow-inner">
            ☕
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-widest uppercase text-white leading-tight">Brewio</h1>
            <p className="text-[11px] text-emerald-200">Terminal 01 — San Fernando</p>
          </div>
        </div>
        <div className="text-xs bg-[#004f34] px-3.5 py-1.5 rounded-full text-emerald-100 flex items-center gap-2 border border-emerald-600/50">
          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
          Register Online
        </div>
      </header>
      
      <POSClient initialProducts={products} />
    </main>
  )
}