# VDumpling Dynasty Jatni: campus pre-order app

A small installable web app (PWA) for students at NISER, IIT Bhubaneswar and Centurion
University to pre-order, pay online through Cashfree, and collect at the campus gate.

## How it works

- One delivery run per campus each evening; the time shown is when the rider reaches the gate. Times, cut-off, minimum order and drop points
  are in `shared/config.js`.
- Ordering is open from `ORDER_OPENS` (12:00 PM) until each run's cut-off, for the same evening only.
  Outside that window the app says when ordering is next possible and the server refuses orders.
- Prices come from the website's menu (`../src/data/menuData.js`), copied in at build time
  by `scripts/sync-menu.mjs`, so the site and this app never disagree.
- The server re-prices every order from item ids. The browser cannot change the amount.
- An order is marked paid only after the server asks Cashfree for its status.
- Menu prices exclude GST. The bill adds 5% (CGST 2.5% + SGST 2.5%) and rounds to the nearest rupee.
- Staff sign in at `/staff` and keep it open on the tablet. A bell rings until each new paid
  order is accepted; "Mark ready and print" prints a KOT and a customer bill sized for an 80 mm printer.

## Screens

| Path | Who | What |
|---|---|---|
| `/` | Customer | Choose campus, choose food, pay |
| `/status?order_id=…` | Customer | Confirmation after payment |
| `/staff` | Everyone who works here | Sign in with mobile number and PIN. Kitchen / biller: orders, bell, accept, ready, print, stop ordering, sold out. Rider: deliveries. Manager: both. Owner: all of it, plus coupons, team and the action log |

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
2. Neon database: project `vdd-preorder` (Singapore) already has `db/schema.sql` applied.
3. Add the environment variables listed in `.env.example`.
4. In the Cashfree dashboard, whitelist the app's domain for web checkout.
5. Test a full payment with `CASHFREE_ENV=sandbox` before switching to `production`.

## Guardrails

- A pop-up on arrival and a required tick-box before paying state: no cancellation or refund after payment
  (full refund if we cannot deliver), be at the gate, uncollected orders are left at the gate.
- Staff can stop and restart ordering from the kitchen screen.
- Each run takes at most `MAX_ORDERS_PER_RUN` paid orders (`shared/config.js`).
- Staff can mark single items sold out from the kitchen screen.
- Coupon codes skip Mo:Mo by default, can be capped, expire, and work once per mobile number.
  GST is charged after the discount.
- The customer's status page updates by itself: order received, accepted, ready, delivered.
- Order alerts (web push): on the kitchen page staff tap "Turn on order alerts" once per device. Every paid
  order then raises a notification even when the browser is in the background, and `/api/nudge` (a Vercel
  cron, every minute from 12:00 PM to 8:30 PM IST) repeats it while an order is unaccepted. Needs
  `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY`; the /admin page makes the pair.
- WhatsApp (Meta Cloud API): the customer gets one message when the kitchen accepts; managers in
  `WHATSAPP_MANAGER_NUMBERS` get one for every paid order. Needs `WHATSAPP_TOKEN`,
  `WHATSAPP_PHONE_NUMBER_ID` and two approved utility templates:
  - `vdd_order_accepted` with 5 values: first name, order number, gate, time, status link.
  - `vdd_new_order` with 7 values: order number, campus, time, customer, mobile, items, amount.

## Not built yet

- Refunds and cancellations (handled by hand from the Cashfree dashboard for now).
- Sending orders into Petpooja automatically; staff key them in from the kitchen screen.

## Staff sign-in and security

- One address, `/staff`. Each person signs in with their mobile number and a 6-digit PIN they choose.
  An owner adds people on the Team tab and gives each a one-time setup code (valid 24 hours).
- PINs and setup codes are stored only as salted scrypt hashes. Five wrong tries lock the account for 15 minutes.
- The sign-in is a random token in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie; the database keeps only its
  SHA-256. Kitchen and rider sign-ins last 16 hours, owner and manager 7 days.
- Every staff request is checked on the server against the role table in `shared/roles.js`, and changes are
  refused unless they come from this site's own pages.
- Reports tab (owner and manager): a day-end report for any date (orders, items, GST, amount collected, CSV
  download, print) and 90-day trends. Paid orders are never deleted, so the history keeps growing.
- Menu tab (owner): change a price, name or description, hide an item, add items and categories. Edits are
  kept in the database (`settings.menuEdits`) and apply to this app only; the main website is not changed.
  Website items that were never edited still follow the website menu at each deploy.
- Removing a person signs them out everywhere at once. Every action is written to `audit_log` with the name and time.
- `ADMIN_KEY` is used once, to add the first owner while the staff list is empty. `KITCHEN_KEY` is no longer used.

## Security hardening (after the December 2026 test)

- On the live site the app refuses orders if the Cashfree keys or the database are missing. Demo mode works only off-production.
- Request limits, counted in the `rate_limits` table: 6 orders per mobile number per 30 minutes, 60 orders and 30 coupon checks
  per network address per 10 minutes, 900 order look-ups per address per 5 minutes, 40 sign-in tries per address per 15 minutes.
- Sign-in lockout is per mobile number and address (5 wrong tries, 15 minutes), with a cap of 30 per number, and answers are the
  same whether or not the number belongs to staff.
- Order numbers end in 12 characters from a cryptographic source.
- `vercel.json` sends Content-Security-Policy, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy and HSTS.
- CSV exports prefix formula-like cells; alert registration accepts only known push services; settings are saved with a
  version check so simultaneous edits are not lost; payment return links only use this site's own addresses.
- Accepted risk: coupons are once per mobile number without OTP, so keep coupon values small. A run can exceed
  `MAX_ORDERS_PER_RUN` by a few if several customers pay at the same moment.
