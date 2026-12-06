'use client'

import { useCallback, useSyncExternalStore } from 'react'

// A tiny localStorage-backed store. Server render (and the first hydration pass) sees the
// fallback; the browser then switches to the saved value without a hydration mismatch.

const cache = new Map<string, unknown>()
const listeners = new Map<string, Set<() => void>>()

function read<T>(key: string, fallback: T): T {
  if (!cache.has(key)) {
    try {
      const raw = localStorage.getItem(key)
      cache.set(key, raw === null ? fallback : JSON.parse(raw))
    } catch {
      cache.set(key, fallback)
    }
  }
  return cache.get(key) as T
}

function subscribe(key: string, cb: () => void) {
  const set = listeners.get(key) ?? new Set()
  set.add(cb)
  listeners.set(key, set)
  const onStorage = (e: StorageEvent) => {
    if (e.key === key) {
      cache.delete(key)
      cb()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    set.delete(cb)
    window.removeEventListener('storage', onStorage)
  }
}

export function writePersistent<T>(key: string, value: T) {
  cache.set(key, value)
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {}
  listeners.get(key)?.forEach((cb) => cb())
}

export function usePersistent<T>(key: string, fallback: T) {
  const value = useSyncExternalStore(
    useCallback((cb) => subscribe(key, cb), [key]),
    () => read(key, fallback),
    () => fallback
  )
  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      const prev = read(key, fallback)
      writePersistent(key, typeof next === 'function' ? (next as (p: T) => T)(prev) : next)
    },
    // fallback is expected to be a constant
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key]
  )
  return [value, set] as const
}
