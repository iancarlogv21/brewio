'use server'

import { db } from '../lib/db'
import { revalidatePath } from 'next/cache'
import crypto from 'crypto'

interface CartItem {
  productId: string
  quantity: number
  size: string
  addons: string
  price: number
}

export async function processOrder(cart: CartItem[], customerPhone?: string) {
  try {
    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
    const orderId = crypto.randomUUID()

    const insertOrder = db.prepare(
      'INSERT INTO "Order" (id, total, customerPhone) VALUES (?, ?, ?)'
    )
    insertOrder.run(orderId, total, customerPhone || null)

    const insertItem = db.prepare(
      'INSERT INTO OrderItem (id, orderId, productId, quantity, size, addons) VALUES (?, ?, ?, ?, ?, ?)'
    )
    const updateStock = db.prepare(
      'UPDATE Product SET stock = stock - ? WHERE id = ?'
    )

    for (const item of cart) {
      insertItem.run(crypto.randomUUID(), orderId, item.productId, item.quantity, item.size, item.addons)
      updateStock.run(item.quantity, item.productId)
    }

    if (customerPhone) {
      const earnedPoints = Math.floor(total / 100)
      const checkLoyalty = db.prepare('SELECT * FROM Loyalty WHERE phone = ?').get(customerPhone) as { points: number } | undefined
      
      if (checkLoyalty) {
        db.prepare('UPDATE Loyalty SET points = points + ? WHERE phone = ?').run(earnedPoints, customerPhone)
      } else {
        db.prepare('INSERT INTO Loyalty (id, phone, name, points) VALUES (?, ?, ?, ?)').run(
          crypto.randomUUID(),
          customerPhone,
          'Valued Customer',
          earnedPoints
        )
      }
    }

    revalidatePath('/')
    return { success: true }
  } catch (error) {
    console.error('Checkout error:', error)
    return { success: false, error: 'Failed to process order' }
  }
}