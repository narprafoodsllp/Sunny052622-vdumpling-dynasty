import { menuFor } from '../shared/menu.js';
import { DROPS, MIN_ORDER, MAX_QTY, MAX_ORDERS_PER_RUN } from '../shared/config.js';
import { todayRuns, closedMessage, todayIST } from '../shared/slots.js';
import { applyCoupon, normaliseCode } from '../shared/coupon.js';
import { billFor } from '../shared/bill.js';
import { randomInt } from 'node:crypto';
import { getOrder, setStatus, paidCounts, getSetting, couponUsedBy, hit, usingDatabase } from './_store.js';
import { notifyPaid } from './_notify.js';
import { cashfreeOrderStatus, cashfreePayments, demoMode } from './_cashfree.js';

// The Jatni menu as it stands now: the website menu plus the owner's edits.
export const menuNow = async () => menuFor(await getSetting('menuEdits', null));

export class BadRequest extends Error {}

// Rebuilds the order from item ids and quantities using server-side prices,
// so a tampered browser cannot change what is charged.
export function priceOrder(body, now = new Date(), menuItems = menuFor(null).items) {
  const MENU = new Map(menuItems.map((m) => [m.id, m]));
  const name = String(body?.name || '').trim().slice(0, 60);
  const phone = String(body?.phone || '').replace(/\D/g, '').slice(-10);
  const hostel = String(body?.hostel || '').trim().slice(0, 80);
  if (name.length < 2) throw new BadRequest('Please enter your name.');
  if (!/^[6-9]\d{9}$/.test(phone)) throw new BadRequest('Please enter a 10-digit mobile number.');

  const run = todayRuns(now).find((r) => r.id === body?.dropId);
  if (!run || !DROPS.some((d) => d.id === body?.dropId)) throw new BadRequest('Please choose a campus.');
  // Same-evening orders only: refuse before ordering opens and after the cut-off.
  if (!run.open) throw new BadRequest(closedMessage(run));

  if (!Array.isArray(body?.items) || body.items.length === 0) throw new BadRequest('Your cart is empty.');
  const merged = new Map();
  for (const it of body.items) {
    const item = MENU.get(Number(it?.id));
    const qty = Math.floor(Number(it?.qty));
    if (!item || !(qty >= 1)) throw new BadRequest('One of the items is no longer available.');
    merged.set(item.id, Math.min(MAX_QTY, (merged.get(item.id) || 0) + qty));
  }
  const items = [...merged].map(([id, qty]) => {
    const m = MENU.get(id);
    return { id, name: m.name, price: m.price, qty, isVeg: m.isVeg, category: m.category };
  });
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  if (subtotal < MIN_ORDER) throw new BadRequest(`Minimum order is ₹${MIN_ORDER} before GST.`);
  return { name, phone, hostel, drop_id: run.id, service_date: run.serviceDate, items, subtotal, coupon_code: null, discount: 0, amount: billFor(subtotal).total };
}

// Works out what a coupon code takes off these items for this phone number.
// Returns { code, discount, error }; error is a message for the customer.
export async function couponFor(rawCode, items, phone, now = new Date()) {
  const code = normaliseCode(rawCode);
  if (!code) return { code: '', discount: 0, error: '' };
  const coupons = await getSetting('coupons', []);
  const coupon = coupons.find((c) => c.code === code);
  const result = applyCoupon(coupon, items, todayIST(now));
  if (result.discount > 0 && coupon.oncePerPhone && phone && await couponUsedBy(code, phone)) {
    return { code, discount: 0, error: 'That code has already been used with this mobile number.' };
  }
  return { code, ...result };
}

// Whether ordering is switched off by staff, and which of the next runs are full.
export async function shopState(now = new Date()) {
  const paused = await getSetting('paused', false);
  const counts = await paidCounts(todayIST(now));
  const full = todayRuns(now).filter((r) => (counts[r.id] || 0) >= MAX_ORDERS_PER_RUN).map((r) => r.id);
  return { paused: paused === true, full, soldOut: await getSetting('soldOut', []), menu: await menuNow() };
}

export function newOrderId(serviceDate, dropId) {
  // 12 characters from a cryptographic source: far too many to guess. Letters
  // and digits that look alike (0/O, 1/I) are left out because staff read the last six aloud.
  const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const rand = Array.from({ length: 12 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
  return `VDD-${serviceDate.replaceAll('-', '')}-${dropId}-${rand}`;
}

// Brings our record in line with Cashfree and returns the fresh order.
// A failed order is checked again too, because Cashfree lets the customer
// retry on the same checkout until it expires.
export async function syncOrder(id) {
  const order = await getOrder(id);
  if (!order || order.status === 'paid' || demoMode) return order;
  const cf = await cashfreeOrderStatus(id);
  if (cf.status === 'PAID' && cf.amount === Number(order.amount)) {
    if (await setStatus(id, 'paid')) await notifyPaid(order);
  } else if (order.status === 'pending') {
    if (cf.status === 'EXPIRED' || cf.status === 'TERMINATED') {
      await setStatus(id, 'failed');
    } else {
      // Still open at Cashfree: it failed only if every attempt so far has ended without success.
      const attempts = await cashfreePayments(id);
      const stillRunning = attempts.some((s) => s === 'PENDING' || s === 'NOT_ATTEMPTED' || s === 'SUCCESS');
      if (attempts.length > 0 && !stillRunning) await setStatus(id, 'failed');
    }
  }
  return getOrder(id);
}

export function publicOrder(o) {
  const drop = DROPS.find((d) => d.id === o.drop_id);
  return { id: o.id, status: o.status, kitchenStatus: o.kitchen_status, subtotal: o.subtotal, discount: o.discount || 0, couponCode: o.coupon_code || '', amount: o.amount, items: o.items, name: o.name, hostel: o.hostel,
           serviceDate: o.service_date, drop: drop && { name: drop.name, point: drop.point, time: drop.time } };
}

// The address used in payment return links. Only our own hosts are accepted
// from the request; anything else falls back to the public address.
const OWN_HOST = /^(order\.narprafoods\.com|[a-z0-9-]+\.vercel\.app|localhost(:\d+)?)$/i;
export function baseUrl(req) {
  if (process.env.PUBLIC_BASE_URL) return process.env.PUBLIC_BASE_URL.replace(/\/$/, '');
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
  if (!OWN_HOST.test(host)) return 'https://order.narprafoods.com';
  return `${host.startsWith('localhost') ? req.headers['x-forwarded-proto'] || 'http' : 'https'}://${host}`;
}

// On the live site the app must never fall back to test behaviour: no
// "paid without paying" demo orders and no throw-away in-memory storage.
export const isLive = process.env.VERCEL_ENV === 'production';
export const liveButNotReady = isLive && (demoMode || !usingDatabase);

export class TooMany extends Error {}
export function callerIp(req) {
  return String(req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0] || 'unknown').trim().slice(0, 60);
}
// Throws TooMany once `key` has been used more than `limit` times in the window.
export async function limit(key, max, windowSeconds, message = 'Too many tries. Please wait a few minutes and try again.') {
  if ((await hit(key, windowSeconds)) > max) throw new TooMany(message);
}

export function fail(res, err) {
  if (err instanceof BadRequest) return res.status(400).json({ error: err.message });
  if (err instanceof TooMany) return res.status(429).json({ error: err.message });
  console.error(err);
  return res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
}
