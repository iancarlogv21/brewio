'use client'

import Link from 'next/link'
import { useActionState, useEffect, useState } from 'react'
import { staffLogin } from '../../app/actions'
import { CupIcon } from '../ProductImage'

export default function PinLogin({ demoPin = null }: { demoPin?: string | null }) {
  const [state, action, pending] = useActionState(staffLogin, undefined)
  const [pin, setPin] = useState('')

  const press = (d: string) => setPin((p) => (d === '⌫' ? p.slice(0, -1) : p.length < 8 ? p + d : p))

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) setPin((p) => (p.length < 8 ? p + e.key : p))
      else if (e.key === 'Backspace') setPin((p) => p.slice(0, -1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <main className="grain flex min-h-dvh items-center justify-center bg-espresso p-4 text-white">
      <form action={action} className="w-full max-w-xs text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-caramel text-espresso">
          <CupIcon className="h-8" />
        </span>
        <h1 className="mt-4 font-display text-3xl font-semibold">Brewio POS</h1>
        <p className="mt-1 text-sm text-white/60">Enter the staff PIN to open the register</p>
        {demoPin && (
          <div className="mt-5 rounded-2xl bg-white/10 px-4 py-3 text-sm ring-1 ring-white/15">
            <p className="text-white/70">
              Portfolio demo · PIN <b className="font-mono tracking-widest text-honey">{demoPin}</b>
            </p>
            <button type="button" onClick={() => setPin(demoPin)} className="mt-2 rounded-full bg-honey px-3 py-1 text-xs font-bold text-espresso">
              Use demo PIN
            </button>
          </div>
        )}
        <input type="hidden" name="pin" value={pin} />
        <div className="mt-8 flex justify-center gap-3" aria-live="polite" aria-label={`${pin.length} digits entered`}>
          {Array.from({ length: Math.max(4, pin.length) }).map((_, i) => (
            <span key={i} className={`h-3.5 w-3.5 rounded-full transition ${i < pin.length ? 'scale-110 bg-honey' : 'bg-white/20'}`} />
          ))}
        </div>
        {state?.error && <p className="mt-4 text-sm font-semibold text-red-300">{state.error}</p>}
        <div className="mt-8 grid grid-cols-3 gap-3">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0'].map((d) => (
            <button
              type="button"
              key={d}
              onClick={() => press(d)}
              className={`h-16 rounded-2xl bg-white/10 text-2xl font-semibold ring-1 ring-white/10 transition hover:bg-white/15 active:scale-95 ${d === '0' ? 'col-start-2' : ''}`}
            >
              {d}
            </button>
          ))}
          <button
            type="submit"
            disabled={pin.length < 4 || pending}
            className="h-16 rounded-2xl bg-caramel text-base font-bold text-white transition hover:bg-caramel-dark active:scale-95 disabled:opacity-40"
          >
            {pending ? '…' : 'Open'}
          </button>
        </div>
        <Link href="/menu" className="mt-8 inline-block text-xs text-white/40 hover:text-white/70">← Customer menu</Link>
      </form>
    </main>
  )
}
