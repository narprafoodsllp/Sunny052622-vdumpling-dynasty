import { syncOrder } from './_lib.js';

// Cashfree calls this when a payment changes state. We do not trust the
// payload: we only take the order id from it and then ask Cashfree's API,
// with our secret key, what the real status is.
export default async function handler(req, res) {
  try {
    const id = req.body?.data?.order?.order_id;
    if (typeof id === 'string' && /^VDD-[\w-]{6,40}$/.test(id)) await syncOrder(id);
  } catch (err) {
    console.error(err);
  }
  return res.status(200).json({ ok: true });
}
