'use client'

import { useState } from 'react'
import { processOrder } from '../app/actions'

interface Product {
  id: string
  name: string
  price: number
  category: string
  stock: number
  image: string | null
}

interface CartItem {
  productId: string
  name: string
  price: number
  quantity: number
  size: string
  addons: string
}

export default function POSClient({ initialProducts }: { initialProducts: Product[] }) {
  const [cart, setCart] = useState<CartItem[]>([])
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [size, setSize] = useState('Grande')
  const [addons, setAddons] = useState<string[]>([])
  const [activeCategory, setActiveCategory] = useState('All')
  
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({})

  const categories = ['All', ...Array.from(new Set(initialProducts.map((p) => p.category)))]

  const filteredProducts = activeCategory === 'All' 
    ? initialProducts 
    : initialProducts.filter((p) => p.category === activeCategory)

  const addToCart = (product: Product) => {
    const priceModifier = size === 'Venti' ? 35 : size === 'Grande' ? 20 : 0
    const addonTotal = addons.length * 25
    const finalPrice = product.price + priceModifier + addonTotal

    const cartItem: CartItem = {
      productId: product.id,
      name: `${product.name} (${size})`,
      price: finalPrice,
      quantity: 1,
      size,
      addons: addons.join(', '),
    }

    setCart([...cart, cartItem])
    setSelectedProduct(null)
    setAddons([])
    setSize('Grande')
  }

  const handleCheckout = async () => {
    if (cart.length === 0) return
    setLoading(true)
    const res = await processOrder(cart, phone)
    setLoading(false)
    if (res.success) {
      alert('Order transmitted successfully!')
      setCart([])
      setPhone('')
    } else {
      alert('Checkout failed.')
    }
  }

  const subtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0)

  return (
    <div className="flex flex-col lg:flex-row flex-grow max-w-7xl mx-auto w-full p-6 gap-6 items-start">
      
      {/* Left Column: Catalog & Wrapped Category Filter Pills */}
      <div className="w-full lg:w-2/3 flex flex-col gap-4">
        
        {/* Sticky Category Container with Wrapping */}
        <div className="sticky top-16 z-40 bg-[#F3F1E5] py-3 -mx-2 px-2 backdrop-blur-sm border-b border-stone-200/60">
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition shadow-sm ${
                  activeCategory === cat
                    ? 'bg-[#006241] text-white shadow'
                    : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {filteredProducts.map((product) => {
            const hasError = imageErrors[product.id]
            return (
              <button
                key={product.id}
                onClick={() => setSelectedProduct(product)}
                className="bg-white p-3.5 rounded-2xl border border-stone-200 shadow-sm flex flex-col justify-between text-left hover:border-[#006241] hover:shadow-md transition group"
              >
                <div className="overflow-hidden rounded-xl mb-3 h-32 w-full bg-emerald-50/50 flex items-center justify-center border border-stone-100 relative">
                  {product.image && !hasError ? (
                    <img 
                      src={product.image} 
                      alt={product.name} 
                      onError={() => setImageErrors((prev) => ({ ...prev, [product.id]: true }))}
                      className="h-full w-full object-cover group-hover:scale-105 transition duration-300" 
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-emerald-700">
                      <span className="text-2xl mb-1">☕</span>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800/70">Brewio</span>
                    </div>
                  )}
                </div>

                <div>
                  <span className="text-[9px] tracking-wider uppercase font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md inline-block">
                    {product.category}
                  </span>
                  <h3 className="font-semibold text-stone-900 mt-1 text-sm line-clamp-1">{product.name}</h3>
                  <p className="text-[#006241] font-bold mt-0.5 text-sm">₱{product.price.toFixed(2)}</p>
                </div>

                <div className="flex justify-between items-center w-full mt-3 pt-2 border-t border-stone-100 text-xs text-stone-500">
                  <span>Stock: {product.stock}</span>
                  <span className="text-[#006241] font-bold group-hover:underline">+ Add</span>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Right Column: Sticky Pinned Current Order Cart */}
      <div className="w-full lg:w-1/3 lg:sticky lg:top-20 bg-white p-6 rounded-3xl border border-stone-200 shadow-lg flex flex-col justify-between">
        <div>
          <div className="flex justify-between items-center mb-4 border-b border-stone-100 pb-3">
            <h2 className="text-sm font-bold text-stone-900 uppercase tracking-wider">Current Order</h2>
            <span className="text-xs bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-full font-semibold">
              {cart.length} items
            </span>
          </div>

          {cart.length === 0 ? (
            <div className="py-14 text-center text-stone-400">
              <p className="text-3xl mb-2">🛍️</p>
              <p className="text-xs">Your bag is empty. Tap any menu item to start.</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {cart.map((item, idx) => (
                <div key={idx} className="flex justify-between items-start text-xs border-b border-stone-100 pb-2">
                  <div>
                    <p className="font-semibold text-stone-900">{item.name}</p>
                    {item.addons && <p className="text-[10px] text-stone-500">{item.addons}</p>}
                  </div>
                  <span className="font-bold text-stone-800">₱{item.price.toFixed(2)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-6 pt-4 border-t border-stone-200">
          <div className="mb-4">
            <label className="block text-[11px] font-bold text-stone-700 uppercase tracking-wider mb-1">
              Rewards / Customer Phone
            </label>
            <input
              type="text"
              placeholder="0912 345 6789"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#006241] bg-stone-50"
            />
          </div>

          <div className="flex justify-between items-baseline mb-6">
            <span className="text-xs text-stone-600 font-medium">Total Due</span>
            <span className="text-2xl font-extrabold text-stone-900">₱{subtotal.toFixed(2)}</span>
          </div>

          <button
            onClick={handleCheckout}
            disabled={loading || cart.length === 0}
            className="w-full bg-[#006241] hover:bg-[#004f34] disabled:bg-stone-200 disabled:text-stone-400 text-white font-bold py-3.5 rounded-2xl transition shadow-md text-sm tracking-wide"
          >
            {loading ? 'Processing Payment...' : 'Charge / Complete Order'}
          </button>
        </div>
      </div>

      {/* Customization Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white p-6 rounded-3xl max-w-md w-full shadow-2xl border border-stone-100">
            <h3 className="text-base font-bold text-stone-900 mb-1">Customize Item</h3>
            <p className="text-xs text-[#006241] font-semibold mb-4">{selectedProduct.name}</p>
            
            <label className="block text-[11px] font-bold text-stone-700 uppercase tracking-wider mb-2">Select Size</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { name: 'Tall', price: '+₱0' },
                { name: 'Grande', price: '+₱20' },
                { name: 'Venti', price: '+₱35' }
              ].map((s) => (
                <button
                  key={s.name}
                  onClick={() => setSize(s.name)}
                  className={`py-2.5 text-xs rounded-xl border font-semibold flex flex-col items-center justify-center transition ${
                    size === s.name 
                      ? 'bg-[#006241] text-white border-[#006241] shadow-sm' 
                      : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  <span>{s.name}</span>
                  <span className={`text-[9px] mt-0.5 ${size === s.name ? 'text-emerald-200' : 'text-stone-400'}`}>{s.price}</span>
                </button>
              ))}
            </div>

            <label className="block text-[11px] font-bold text-stone-700 uppercase tracking-wider mt-5 mb-2">Modifications & Add-ons (+₱25 each)</label>
            <div className="space-y-2 bg-stone-50 p-3 rounded-2xl border border-stone-200">
              {['Extra Espresso Shot', 'Caramel Drizzle', 'Oat Milk Substitution', 'Whipped Cream'].map((addon) => (
                <label key={addon} className="flex items-center justify-between text-xs text-stone-700 cursor-pointer p-1">
                  <span className="font-medium">{addon}</span>
                  <input
                    type="checkbox"
                    checked={addons.includes(addon)}
                    onChange={(e) => {
                      if (e.target.checked) setAddons([...addons, addon])
                      else setAddons(addons.filter((a) => a !== addon))
                    }}
                    className="rounded text-[#006241] focus:ring-[#006241] w-4 h-4"
                  />
                </label>
              ))}
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setSelectedProduct(null)}
                className="flex-1 py-3 border border-stone-300 rounded-2xl text-xs font-semibold text-stone-600 hover:bg-stone-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={() => addToCart(selectedProduct)}
                className="flex-1 py-3 bg-[#006241] text-white rounded-2xl text-xs font-bold hover:bg-[#004f34] transition shadow-md"
              >
                Add to Bag
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}