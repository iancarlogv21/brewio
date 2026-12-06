'use client'

/* eslint-disable @next/next/no-img-element -- remote menu photos of arbitrary origin */
import { useState } from 'react'

export function CupIcon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden>
      <path d="M10 18h24v12a10 10 0 0 1-10 10h-4a10 10 0 0 1-10-10V18Z" fill="currentColor" opacity=".9" />
      <path d="M34 21h3a5 5 0 0 1 0 10h-3" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <path d="M17 6c-2 3 2 5 0 8M24 6c-2 3 2 5 0 8M31 6c-2 3 2 5 0 8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" opacity=".55" />
    </svg>
  )
}

export default function ProductImage({
  src,
  alt,
  className = '',
}: {
  src: string | null
  alt: string
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) {
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br from-oat to-honey/40 text-mocha ${className}`}>
        <CupIcon className="h-1/3 max-h-14 w-auto" />
      </div>
    )
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      // The image may have failed before React hydrated and attached onError.
      ref={(img) => {
        if (img && img.complete && img.naturalWidth === 0) setFailed(true)
      }}
      className={`object-cover ${className}`}
    />
  )
}
