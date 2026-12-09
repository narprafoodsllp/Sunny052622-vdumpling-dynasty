import { MENU_ITEMS } from '../shared/menuData.js';
import { DROPS, MIN_ORDER, MAX_QTY, MAX_ORDERS_PER_RUN, EXCLUDED_CATEGORIES } from '../shared/config.js';
import { nextRuns, todayIST } from '../shared/slots.js';
import { applyCoupon, normaliseCode } from '../shared/coupon.js';
import { billFor } from '../shared/bill.js';
import { getOrder, setStatus, paidCounts, getSetting, couponUsedBy } from './_store.js';
import { notifyPaid } from './_notify.js';
import { cashfreeOrderStatus, cashfreePayments, demoMode } from './_cashfree.js';

const MENU = new Map(MENU_ITEMS.filter((m) => !EXCLUDED_CATEGORIES.includes(m.category)).map((m) => [m.id, m]));

export class BadRequest extends Error {}

// Rebuilds the order from item ids and quantities using server-side prices,
// so a tampered browser cannot change what is charged.
export function priceOrder(body, now = new Date()) {
  const name = String(body?.name || '').trim().slice(0, 60);
  const phone = String(body?.phone || '').replace(/\D/g, '').slice(-10);
  const hostel = String(body?.hostel || '').trim().slice(0, 80);
  if (name.length < 2) throw new BadRequest('Please enter your name.');
  if (!/^[6-9]\d{9}$/.test(phone)) throw new BadRequest('Please enter a 10-digit mobile number.');

  const run = nextRuns(now).find((r) => r.id === body?.dropId);
  if (!run || !DROPS.some((d) => d.id === body?.dropId)) throw new BadRequest('Please choose a campus.');
  // The customer saw a date when they started; if the cut-off passed meanwhile, say so.
  if (body.serviceDate && body.serviceDate !== run.serviceDate) {
    throw new BadRequest('Orders for that run have just closed. Please check the new delivery date and try again.');
  }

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
  const runs = nextRuns(now);
  const byDate = {};
  for (const date of new Set(runs.map((r) => r.serviceDate))) byDate[date] = await paidCounts(date);
  const full = runs.filter((r) => (byDate[r.serviceDate][r.id] || 0) >= MAX_ORDERS_PER_RUN).map((r) => r.id);
  return { paused: paused === true, full, soldOut: await getSetting('soldOut', []) };
}

export function newOrderId(serviceDate, dropId) {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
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

export function baseUrl(req) {
  if (process.env.PUBLIC_BASE_URL) return process.env.PUBLIC_BASE_URL.replace(/\/$/, '');
  const proto = req.headers['x-forwarded-proto'] || 'https';
  return `${proto}://${req.headers['x-forwarded-host'] || req.headers.host}`;
}

export function fail(res, err) {
  if (err instanceof BadRequest) return res.status(400).json({ error: err.message });
  console.error(err);
  return res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
}
