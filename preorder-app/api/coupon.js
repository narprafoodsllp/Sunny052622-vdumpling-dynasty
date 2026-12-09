import { couponFor, fail, BadRequest } from './_lib.js';
import { MENU_ITEMS } from '../shared/menuData.js';

// Public: tells the customer what a code would take off their cart.
// The real decision is made again when the order is placed.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  try {
    if (!Array.isArray(req.body?.items)) throw new BadRequest('Your cart is empty.');
    const items = req.body.items.slice(0, 60).map((it) => {
      const m = MENU_ITEMS.find((x) => x.id === Number(it?.id));
      const qty = Math.floor(Number(it?.qty));
      return m && qty >= 1 ? { price: m.price, qty, category: m.category } : null;
    }).filter(Boolean);
    const phone = String(req.body.phone || '').replace(/\D/g, '').slice(-10);
    const c = await couponFor(req.body.code, items, /^[6-9]\d{9}$/.test(phone) ? phone : '');
    if (!c.code) throw new BadRequest('Enter a code.');
    if (c.error) throw new BadRequest(c.error);
    return res.status(200).json({ code: c.code, discount: c.discount });
  } catch (err) {
    return fail(res, err);
  }
}
