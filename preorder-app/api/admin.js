import { getSetting, updateSetting } from './_store.js';
import { cleanCoupon, normaliseCode } from '../shared/coupon.js';
import { fail } from './_lib.js';
import { requireStaff } from './_auth.js';
import { audit } from './_staffStore.js';

// Owners only: coupon codes.
export default async function handler(req, res) {
  try {
    const me = await requireStaff(req, res, 'coupons');
    if (!me) return undefined;
    let coupons = await getSetting('coupons', []);
    if (req.method === 'POST') {
      if (req.body?.remove) {
        coupons = await updateSetting('coupons', [], (list) => list.filter((c) => c.code !== normaliseCode(req.body.remove)));
        await audit(me, 'coupon removed', { code: normaliseCode(req.body.remove) });
      } else {
        const { coupon, error } = cleanCoupon(req.body?.coupon);
        if (error) return res.status(400).json({ error });
        coupons = await updateSetting('coupons', [], (list) => [...list.filter((c) => c.code !== coupon.code), coupon]);
        await audit(me, 'coupon saved', { code: coupon.code });
      }
    }
    return res.status(200).json({ coupons });
  } catch (err) {
    return fail(res, err);
  }
}
