'use client'

export default function PrintButton() {
  return (
    <button onClick={() => window.print()} className="rounded-full bg-espresso px-4 py-2 text-sm font-bold text-white">
      Print poster
    </button>
  )
}
