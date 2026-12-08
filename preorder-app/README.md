# VDumpling Dynasty Jatni: campus pre-order app

A small installable web app (PWA) for students at NISER, IIT Bhubaneswar and Centurion
University to pre-order, pay online through Cashfree, and collect at the campus gate.

## How it works

- One delivery run per campus each evening. Times, cut-off, minimum order and drop points
  are in `shared/config.js`.
- Before a run's cut-off, orders are for today. After it, orders are taken for tomorrow.
- Prices come from the website's menu (`../src/data/menuData.js`), copied in at build time
  by `scripts/sync-menu.mjs`, so the site and this app never disagree.
- The server re-prices every order from item ids. The browser cannot change the amount.
- An order is marked paid only after the server asks Cashfree for its status.
- Staff open `/kitchen?key=<KITCHEN_KEY>` to see what to cook and pack for each run.

## Screens

| Path | Who | What |
|---|---|---|
| `/` | Customer | Choose campus, choose food, pay |
| `/status?order_id=…` | Customer | Confirmation after payment |
| `/kitchen?key=…` | Staff | Paid orders for today, grouped by run |

## Run locally

```
npm install
npm run dev:api   # API on :8788 (demo mode and in-memory orders when no env vars are set)
npm run dev       # app on :5173
npm test          # cut-off logic tests
```

## Deploy (Vercel)

1. New Vercel project from this repository, **Root Directory** = `preorder-app`,
   framework preset Vite. Keep "Include files outside the root directory" switched on.
2. Create a Neon database and run `db/schema.sql` on it.
3. Add the environment variables listed in `.env.example`.
4. In the Cashfree dashboard, whitelist the app's domain for web checkout.
5. Test a full payment with `CASHFREE_ENV=sandbox` before switching to `production`.

## Not built yet

- Refunds and cancellations (handled by hand from the Cashfree dashboard for now).
- Sending orders into Petpooja automatically; staff key them in from the kitchen screen.
- Group ordering on one shared link.
