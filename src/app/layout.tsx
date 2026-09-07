import './globals.css'

export const metadata = {
  title: "Brewio — Artisan Coffee & Specialty Beverages",
  description: "Welcome to Brewio. Discover handcrafted artisan coffees, signature espresso drinks, and fresh pastries brewed daily with passion.",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="bg-stone-100 text-stone-900 antialiased">
        {children}
      </body>
    </html>
  )
}