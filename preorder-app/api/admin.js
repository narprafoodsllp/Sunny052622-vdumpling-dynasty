import { timingSafeEqual } from 'node:crypto';
import { getSetting, setSetting } from './_store.js';
import { cleanCoupon, normaliseCode } from '../shared/coupon.js';
import { fail } from './_lib.js';

// Owner only (ADMIN_KEY, different from the staff kitchen key): coupon codes.
function keyOk(given) {
  const want = process.env.ADMIN_KEY || '';
  const a = Buffer.from(String(given || '')), b = Buffer.from(want);
  return want.length >= 10 && a.length === b.length && timingSafeEqual(a, b);
}

export default async function handler(req, res) {
  try {
    if (!keyOk(req.query?.key)) return res.status(401).json({ error: 'Wrong admin key.' });
    res.setHeader('cache-control', 'no-store');
    let coupons = await getSetting('coupons', []);
    if (req.method === 'POST') {
      if (req.body?.remove) {
        coupons = coupons.filter((c) => c.code !== normaliseCode(req.body.remove));
      } else {
        const { coupon, error } = cleanCoupon(req.body?.coupon);
        if (error) return res.status(400).json({ error });
        coupons = [...coupons.filter((c) => c.code !== coupon.code), coupon];
      }
      await setSetting('coupons', coupons);
    }
    return res.status(200).json({ coupons });
  } catch (err) {
    return fail(res, err);
  }
}
