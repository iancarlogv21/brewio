import Link from 'next/link'
import ProductImage, { CupIcon } from '../ProductImage'
import { PESOS_PER_BEAN, REDEEM_BEANS, REDEEM_VALUE, peso, type Product } from '../../lib/menu'

const img = (id: string, w = 900) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`

const CATEGORIES = [
  { name: 'Espresso bar', blurb: 'Lattes, mochas & americanos', photo: '1509042239860-f550ce710b93' },
  { name: 'Frappes & shakes', blurb: 'Thick, cold and indulgent', photo: '1577805947697-89e18249d767' },
  { name: 'Cakes', blurb: 'Cheesecakes to chocolate layers', photo: '1606890737304-57a1ca8a5b62' },
  { name: 'All-day meals', blurb: 'Sisig, pasta & rice plates', photo: '1604908177453-7462950a6a3b' },
]

const STEPS = [
  { n: '01', title: 'Order from your phone', body: 'Scan the QR at the counter or open the menu anywhere. Pick a size, sweetness and extras.' },
  { n: '02', title: 'We brew it fresh', body: 'Your order lands on the bar instantly. Watch it go from received to ready, live.' },
  { n: '03', title: 'Grab it & go', body: 'Your phone chimes when it’s ready. Show your number and pay with cash or GCash.' },
]

export default function Landing({ featured, itemCount, demo }: { featured: Product[]; itemCount: number; demo: boolean }) {
  return (
    <div className="min-h-dvh overflow-x-clip bg-crema">
      {demo && (
        <div className="bg-honey px-4 py-2 text-center text-xs font-semibold text-espresso">
          ☕ Portfolio demo of a café ordering + POS system.{' '}
          <Link href="/pos" className="underline underline-offset-2">Try the staff side →</Link>
        </div>
      )}

      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-oat/70 bg-crema/85 backdrop-blur-xl">
        <nav className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2" aria-label="Brewio home">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-espresso text-caramel">
              <CupIcon className="h-5" />
            </span>
            <span className="font-display text-xl font-semibold tracking-tight">Brewio</span>
          </Link>
          <div className="hidden items-center gap-6 text-sm font-semibold text-roast md:flex">
            <Link href="/menu" className="hover:text-caramel-dark">Menu</Link>
            <a href="#how" className="hover:text-caramel-dark">How it works</a>
            <a href="#rewards" className="hover:text-caramel-dark">Rewards</a>
            <a href="#visit" className="hover:text-caramel-dark">Visit us</a>
          </div>
          <Link
            href="/menu"
            className="ml-auto rounded-full bg-espresso px-5 py-2.5 text-sm font-bold text-white transition hover:bg-caramel-dark active:scale-95"
          >
            Order now
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="relative">
        <div className="absolute -left-40 top-20 h-96 w-96 rounded-full bg-honey/30 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-10 sm:px-6 md:pt-16 lg:grid-cols-[1.05fr_1fr] lg:pb-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-caramel-dark shadow-soft ring-1 ring-oat">
              <span className="h-1.5 w-1.5 rounded-full bg-caramel" /> Handcrafted daily in San Fernando
            </p>
            <h1 className="mt-6 font-display text-[3.1rem] font-semibold leading-[0.98] tracking-tight text-espresso sm:text-7xl lg:text-[5.4rem]">
              Your daily ritual,
              <br />
              <span className="italic text-caramel">brewed with heart.</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-mocha">
              Espresso pulled to order, frappes made thick, cakes sliced generous. Order ahead from your phone and skip the line.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/menu"
                className="group flex h-14 items-center gap-3 rounded-full bg-caramel pl-7 pr-2 text-base font-bold text-white shadow-lift transition hover:bg-caramel-dark active:scale-[0.98]"
              >
                Start your order
                <span className="grid h-10 w-10 place-items-center rounded-full bg-white/20 transition group-hover:translate-x-0.5">→</span>
              </Link>
              <a href="#favorites" className="flex h-14 items-center rounded-full px-6 text-base font-bold text-espresso ring-1 ring-latte/50 transition hover:bg-white">
                See favorites
              </a>
            </div>
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-oat pt-6">
              <Stat value={`${itemCount}`} label="items on the menu" />
              <Stat value="~10 min" label="average pickup" />
              <Stat value={`${REDEEM_BEANS}`} label={`beans = ${peso(REDEEM_VALUE)} off`} />
            </dl>
          </div>

          {/* Collage */}
          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[40px] bg-oat shadow-lift">
              <ProductImage src={img('1495474472287-4d71bcdd2085', 1000)} alt="Friends sharing lattes" className="h-full w-full" />
              <div className="absolute inset-0 bg-gradient-to-t from-espresso/40 via-transparent to-transparent" />
            </div>
            <div className="absolute -left-4 bottom-10 w-56 rounded-3xl bg-foam p-3 shadow-lift ring-1 ring-oat sm:-left-10">
              <div className="flex items-center gap-3">
                <ProductImage src={img('1461023058943-07fcbe16d735', 200)} alt="" className="h-14 w-14 shrink-0 rounded-2xl" />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-matcha">● Ready for pickup</p>
                  <p className="truncate text-sm font-semibold">Iced Café Latte</p>
                  <p className="text-xs text-mocha">Order #024 · for Bea</p>
                </div>
              </div>
            </div>
            <div className="absolute -right-2 top-8 rounded-2xl bg-espresso px-4 py-3 text-white shadow-lift sm:-right-6">
              <p className="text-[11px] text-white/60">You earned</p>
              <p className="font-display text-xl font-semibold">+8 beans 🫘</p>
            </div>
          </div>
        </div>
      </section>

      {/* Marquee */}
      <div className="overflow-hidden border-y border-espresso bg-espresso py-4 text-honey">
        <div className="flex w-max animate-marquee whitespace-nowrap font-display text-2xl italic">
          {[0, 1].map((k) => (
            <div key={k} className="flex gap-10 pr-10" aria-hidden={k === 1}>
              {['Fresh espresso', 'Thick frappes', 'Cheesecake by the slice', 'Sizzling sisig', 'Sea salt cream foam', 'Oat milk, always', 'Pay with GCash'].map((t) => (
                <span key={t} className="flex items-center gap-10">
                  {t} <span className="text-caramel not-italic">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Featured drink */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="grid overflow-hidden rounded-[40px] bg-roast text-white shadow-lift md:grid-cols-2">
          <div className="relative min-h-72">
            <ProductImage src={img('1514066558159-fc8c737ef259', 1000)} alt="Iced latte being poured" className="absolute inset-0 h-full w-full" />
          </div>
          <div className="grain flex flex-col justify-center p-8 sm:p-12">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-honey">House signature</p>
            <h2 className="mt-3 font-display text-4xl font-semibold leading-tight sm:text-5xl">
              Sea salt cream foam, <span className="italic text-honey">on anything.</span>
            </h2>
            <p className="mt-4 max-w-md leading-relaxed text-white/75">
              Silky, lightly salted cold foam that melts into your iced latte, mocha or Americano. Add it to any drink for {peso(35)}.
            </p>
            <Link href="/menu" className="mt-8 inline-flex h-12 w-fit items-center rounded-full bg-honey px-6 font-bold text-espresso transition hover:brightness-105">
              Try it on your order →
            </Link>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-20 bg-foam py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading eyebrow="How it works" title="Skip the line in three taps." />
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.n} className="rounded-[32px] bg-crema p-7 ring-1 ring-oat">
                <p className="font-display text-5xl font-semibold text-caramel/70">{s.n}</p>
                <h3 className="mt-6 text-xl font-bold">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-mocha">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Favorites */}
      <section id="favorites" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow="Crowd favorites" title="What everyone’s ordering." />
          <Link href="/menu" className="font-bold text-caramel-dark hover:underline">Full menu →</Link>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
          {featured.map((p) => (
            <Link key={p.id} href="/menu" className="group overflow-hidden rounded-[28px] bg-white shadow-soft ring-1 ring-oat/70 transition hover:-translate-y-1 hover:shadow-lift">
              <div className="aspect-square overflow-hidden bg-oat">
                <ProductImage src={p.image} alt={p.name} className="h-full w-full transition duration-500 group-hover:scale-105" />
              </div>
              <div className="flex flex-col gap-1 p-3 sm:flex-row sm:items-end sm:justify-between sm:gap-2 sm:p-4">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-latte">{p.category}</p>
                  <p className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug sm:line-clamp-1 sm:text-base">{p.name}</p>
                </div>
                <p className="shrink-0 font-bold text-roast">{peso(p.price)}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {CATEGORIES.map((c) => (
            <Link key={c.name} href="/menu" className="group relative aspect-[3/4] overflow-hidden rounded-[28px] bg-espresso sm:rounded-[32px]">
              <ProductImage src={img(c.photo, 700)} alt={c.name} className="h-full w-full opacity-90 transition duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-espresso via-espresso/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 text-white sm:p-6">
                <h3 className="font-display text-lg font-semibold leading-tight sm:text-2xl">{c.name}</h3>
                <p className="mt-1 hidden text-sm text-white/70 sm:block">{c.blurb}</p>
                <span className="mt-2 inline-block text-sm font-bold text-honey sm:mt-4">Order →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Rewards */}
      <section id="rewards" className="grain scroll-mt-20 bg-espresso py-20 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-honey">Brewio Beans</p>
            <h2 className="mt-3 font-display text-4xl font-semibold leading-tight sm:text-6xl">
              Every cup gets you <span className="italic text-honey">closer to free.</span>
            </h2>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-white/70">
              No app to download, no card to carry. Just add your mobile number when you order.
            </p>
            <ul className="mt-8 space-y-4">
              {[
                ['Earn', `1 bean for every ${peso(PESOS_PER_BEAN)} you spend`],
                ['Track', 'See your balance on every order receipt'],
                ['Redeem', `${REDEEM_BEANS} beans = ${peso(REDEEM_VALUE)} off at the counter`],
              ].map(([k, v]) => (
                <li key={k} className="flex items-center gap-4">
                  <span className="grid h-10 w-20 shrink-0 place-items-center rounded-full bg-white/10 text-sm font-bold text-honey ring-1 ring-white/15">{k}</span>
                  <span className="text-white/85">{v}</span>
                </li>
              ))}
            </ul>
          </div>
          {/* Loyalty card */}
          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute inset-0 translate-x-4 translate-y-4 rotate-3 rounded-[32px] bg-caramel/40" />
            <div className="relative rounded-[32px] bg-gradient-to-br from-caramel to-caramel-dark p-7 shadow-lift">
              <div className="flex items-center justify-between">
                <span className="font-display text-2xl font-semibold">Brewio</span>
                <span className="text-3xl">🫘</span>
              </div>
              <p className="mt-10 text-sm text-white/75">Bea’s balance</p>
              <p className="font-display text-6xl font-semibold">38 <span className="text-2xl">beans</span></p>
              <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-white/25">
                <div className="h-full w-[76%] rounded-full bg-white" />
              </div>
              <p className="mt-2 text-sm text-white/80">12 more to unlock {peso(REDEEM_VALUE)} off</p>
            </div>
          </div>
        </div>
      </section>

      {/* Visit */}
      <section id="visit" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6">
        <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
          <div className="relative min-h-80 overflow-hidden rounded-[40px] bg-oat">
            <ProductImage src={img('1442512595331-e89e73853f31', 1200)} alt="Brewio’s espresso bar" className="absolute inset-0 h-full w-full" />
            <div className="absolute inset-0 bg-gradient-to-r from-espresso/70 to-transparent" />
            <div className="absolute bottom-0 left-0 p-8 text-white">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-honey">Visit us</p>
              <h2 className="mt-2 font-display text-4xl font-semibold">Brewio San Fernando</h2>
              <p className="mt-1 text-white/75">Pickup counter · Dine-in · Free Wi-Fi</p>
            </div>
          </div>
          <div className="rounded-[40px] bg-foam p-8 ring-1 ring-oat">
            <h3 className="font-display text-2xl font-semibold">Opening hours</h3>
            <dl className="mt-5 divide-y divide-oat">
              {[
                ['Monday – Friday', '7:00 AM – 10:00 PM'],
                ['Saturday', '8:00 AM – 11:00 PM'],
                ['Sunday', '8:00 AM – 9:00 PM'],
              ].map(([d, h]) => (
                <div key={d} className="flex justify-between py-3 text-sm">
                  <dt className="font-semibold">{d}</dt>
                  <dd className="text-mocha">{h}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 text-sm text-mocha">We accept cash and GCash. Online orders are paid at pickup.</p>
            <Link href="/menu" className="mt-6 flex h-12 items-center justify-center rounded-full bg-espresso font-bold text-white transition hover:bg-caramel-dark">
              Order for pickup
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-oat bg-foam">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-espresso text-caramel">
              <CupIcon className="h-4" />
            </span>
            <span className="font-display text-lg font-semibold">Brewio</span>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-mocha">
            <Link href="/menu" className="hover:text-espresso">Menu</Link>
            <a href="#rewards" className="hover:text-espresso">Rewards</a>
            <a href="#visit" className="hover:text-espresso">Visit</a>
            <Link href="/pos" className="hover:text-espresso">Staff</Link>
          </div>
          <p className="text-xs text-latte">
            © {new Date().getFullYear()} Brewio{demo ? ' · A portfolio project. Photos from Unsplash.' : ''}
          </p>
        </div>
      </footer>
    </div>
  )
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <dt className="sr-only">{label}</dt>
      <dd className="font-display text-2xl font-semibold text-espresso sm:text-3xl">{value}</dd>
      <dd className="mt-0.5 text-xs leading-snug text-mocha">{label}</dd>
    </div>
  )
}

function SectionHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-caramel-dark">{eyebrow}</p>
      <h2 className="mt-2 font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">{title}</h2>
    </div>
  )
}
