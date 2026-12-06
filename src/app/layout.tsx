import type { Metadata, Viewport } from 'next'
import { Fraunces, Plus_Jakarta_Sans } from 'next/font/google'
import './globals.css'

const display = Fraunces({ subsets: ['latin'], variable: '--font-display-face', axes: ['SOFT', 'opsz'] })
const body = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-body' })

export const metadata: Metadata = {
  title: 'Brewio — Order ahead, skip the line',
  description:
    'Handcrafted coffee, frappes, cakes and all-day rice meals. Order from your phone and pick up at the Brewio counter.',
  applicationName: 'Brewio',
  appleWebApp: { capable: true, title: 'Brewio', statusBarStyle: 'black-translucent' },
}

export const viewport: Viewport = {
  themeColor: '#1f1410',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="min-h-dvh font-sans antialiased">{children}</body>
    </html>
  )
}
