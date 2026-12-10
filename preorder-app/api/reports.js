import { todayIST } from '../shared/slots.js';
import { dayReport, trends, addDays } from '../shared/reports.js';
import { paidOrdersFor, paidOrdersBetween } from './_store.js';
import { requireStaff } from './_auth.js';
import { fail } from './_lib.js';

const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || '');

// Owners and the manager. GET ?date=YYYY-MM-DD: that day's report and its orders.
// GET ?trends=1: the last 90 days.
export default async function handler(req, res) {
  try {
    const me = await requireStaff(req, res, 'reports');
    if (!me) return undefined;
    const today = todayIST();
    if (req.query?.trends) {
      const from = addDays(today, -89);
      return res.status(200).json(trends(await paidOrdersBetween(from, today), from, today));
    }
    const date = isDate(req.query?.date) && req.query.date <= today ? req.query.date : today;
    const orders = await paidOrdersFor(date);
    return res.status(200).json({ date, today, ...dayReport(orders),
      orders: orders.map((o) => ({ id: o.id, drop_id: o.drop_id, name: o.name, phone: o.phone, items: o.items, subtotal: o.subtotal, discount: o.discount || 0, coupon_code: o.coupon_code || '', amount: o.amount, kitchen_status: o.kitchen_status })) });
  } catch (err) {
    return fail(res, err);
  }
}
