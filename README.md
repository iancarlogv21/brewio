# Brewio: order-ahead café + POS

One Next.js app with two sides:

| Route | Who | What |
|---|---|---|
| `/` | Customers | Scan the QR code or open the link, customize drinks (size, sweetness, add-ons, notes), and place a pickup order. Payment is at the counter. |
| `/order/[id]` | Customers | Live order tracker. It updates on its own and chimes/vibrates when the order is ready. Also shows the customer's loyalty beans. |
| `/pos` | Cashier / barista | Staff PIN login, then four tabs: **Register** (walk-in orders, cash change calculator, GCash/Card, beans redemption), **Queue** (online and walk-in orders together: New → Preparing → Ready → Claimed), **Stock** (restock or mark items sold out), **Sales** (today's numbers). |
| `/pos/qr` | Staff | Printable QR poster that points customers to the menu. |

## Run it

```bash
npm install
npm run dev          # listens on 0.0.0.0:3000
```

To let phones on the shop Wi-Fi order, open `http://<this-computer's-LAN-IP>:3000`, for example `http://192.168.1.5:3000`.
Open `/pos/qr` from that address before printing, so the QR code points to a URL that phones can reach.

## Settings (environment variables)

All variables are listed in [`.env.example`](.env.example). For local development, put them in `.env.local`. For Vercel, add them in **Project → Settings → Environment Variables**.

| Variable | Default | Purpose |
|---|---|---|
| `STAFF_PIN` | `1234` | PIN for `/pos` |
| `STAFF_SECRET` | built-in | Secret that signs the staff session cookie. Use a long random value. |
| `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN` | empty | Turso database. If empty, the app uses the local file `prisma/dev.db`. |
| `DEMO_MODE` | `false` | Portfolio mode: shows a demo banner, shows the PIN on the login screen, and adds a "Reset demo" button |
| `SHOP_UTC_OFFSET_HOURS` | `8` | Shop timezone. Used for the daily order numbers and today's sales. |
| `PUBLIC_URL` | request host | Base URL encoded in the QR poster |

## Deploy (Vercel + Turso)

1. Create a database at [turso.tech](https://turso.tech). Copy its URL (`libsql://…`) and create an auth token.
2. Seed the database: put the URL and token in `.env.local`, then run `node --env-file=.env.local setup-db.mjs`.
3. Import the GitHub repo in [Vercel](https://vercel.com/new) and add the environment variables above.
4. Deploy. The app adds any missing tables and columns on its first request.

## Data

- SQLite through `@libsql/client` (see `src/lib/db.ts`): Turso in production, the local file `prisma/dev.db` in development. The database file is not committed. New columns are added automatically on startup.
- `node setup-db.mjs` re-seeds the menu and **clears all orders and loyalty data**.
- Prices are always recalculated on the server from `src/lib/menu.ts`, which holds the sizes, add-ons, and loyalty rules. Stock is checked and deducted when an order is placed, and returned if the order is cancelled.
- Loyalty ("beans"): customers earn 1 bean per ₱20 spent. Cashiers can redeem 50 beans for ₱50 off at the register.
