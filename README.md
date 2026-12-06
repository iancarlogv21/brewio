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

| Variable | Default | Purpose |
|---|---|---|
| `STAFF_PIN` | `1234` | PIN for `/pos`. **Change it before going live.** |
| `STAFF_SECRET` | built-in | Secret used to sign the staff session cookie. Set a long random value in production. |
| `PUBLIC_URL` | request host | Base URL encoded in the QR poster once deployed, for example `https://order.brewio.ph` |

## Data

- SQLite file at `prisma/dev.db`, accessed with `node:sqlite` (see `src/lib/db.ts`). New columns are added automatically on startup.
- `node setup-db.mjs` re-seeds the menu and **clears all orders**.
- Prices are always recalculated on the server from `src/lib/menu.ts`, which holds the sizes, add-ons, and loyalty rules. Stock is checked and deducted when an order is placed, and returned if the order is cancelled.
- Loyalty ("beans"): customers earn 1 bean per ₱20 spent. Cashiers can redeem 50 beans for ₱50 off at the register.
