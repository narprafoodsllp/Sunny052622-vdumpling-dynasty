import { timingSafeEqual } from 'node:crypto';
import { DROPS } from '../shared/config.js';
import { todayIST } from '../shared/slots.js';
import { paidOrdersFor } from './_store.js';
import { fail } from './_lib.js';

function keyOk(given) {
  const want = process.env.KITCHEN_KEY || '';
  const a = Buffer.from(String(given || '')), b = Buffer.from(want);
  return want.length >= 8 && a.length === b.length && timingSafeEqual(a, b);
}

// Paid orders for one day, grouped by campus run, for the kitchen screen.
export default async function handler(req, res) {
  try {
    if (!keyOk(req.query?.key)) return res.status(401).json({ error: 'Wrong kitchen key.' });
    const date = /^\d{4}-\d{2}-\d{2}$/.test(req.query?.date || '') ? req.query.date : todayIST();
    const orders = await paidOrdersFor(date);
    const runs = DROPS.map((d) => {
      const mine = orders.filter((o) => o.drop_id === d.id);
      const totals = new Map();
      for (const o of mine) for (const i of o.items) totals.set(i.name, (totals.get(i.name) || 0) + i.qty);
      return { ...d, orders: mine, totals: [...totals].map(([name, qty]) => ({ name, qty })).sort((a, b) => b.qty - a.qty),
               amount: mine.reduce((s, o) => s + Number(o.amount), 0) };
    });
    res.setHeader('cache-control', 'no-store');
    return res.status(200).json({ date, runs });
  } catch (err) {
    return fail(res, err);
  }
}
