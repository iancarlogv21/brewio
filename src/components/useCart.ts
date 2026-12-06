'use client'

import { useCallback, useMemo, useState } from 'react'
import type { CartLine } from '../lib/menu'
import { usePersistent } from './usePersistent'

const NO_LINES: CartLine[] = []

/** Cart state; with a storageKey it persists in localStorage (customers keep their bag across reloads). */
export function useCart(storageKey?: string) {
  const [memLines, setMemLines] = useState<CartLine[]>(NO_LINES)
  const [storedLines, setStoredLines] = usePersistent<CartLine[]>(storageKey ?? 'brewio:unused', NO_LINES)
  const lines = storageKey ? storedLines : memLines
  const setLines = storageKey ? setStoredLines : setMemLines

  const add = useCallback((line: CartLine) => {
    setLines((prev) => {
      const i = prev.findIndex((l) => l.key === line.key)
      if (i === -1) return [...prev, line]
      const next = [...prev]
      next[i] = { ...next[i], quantity: next[i].quantity + line.quantity }
      return next
    })
  }, [setLines])

  const setQty = useCallback((key: string, quantity: number) => {
    setLines((prev) =>
      quantity <= 0 ? prev.filter((l) => l.key !== key) : prev.map((l) => (l.key === key ? { ...l, quantity } : l))
    )
  }, [setLines])

  const clear = useCallback(() => setLines(NO_LINES), [setLines])

  const count = useMemo(() => lines.reduce((s, l) => s + l.quantity, 0), [lines])
  const subtotal = useMemo(() => lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0), [lines])

  return { lines, add, setQty, clear, count, subtotal }
}

export function toOrderLines(lines: CartLine[]) {
  return lines.map((l) => ({
    productId: l.productId,
    quantity: l.quantity,
    size: l.size,
    addons: l.addons,
    sugar: l.sugar,
    note: l.note,
  }))
}

export function describeLine(l: { size: string | null; sugar: string | null; addons: string[] | string | null }) {
  const addons = Array.isArray(l.addons) ? l.addons : l.addons ? l.addons.split(', ') : []
  return [l.size, l.sugar && l.sugar !== '100%' ? `${l.sugar} sugar` : null, ...addons].filter(Boolean).join(' · ')
}
