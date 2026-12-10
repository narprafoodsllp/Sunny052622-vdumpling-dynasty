import { priceOrder, menuNow, newOrderId, baseUrl, fail, shopState, couponFor, BadRequest, liveButNotReady, limit, callerIp } from './_lib.js';
import { billFor } from '../shared/bill.js';
import { notifyPaid } from './_notify.js';
import { insertOrder, setStatus } from './_store.js';
import { createCashfreeOrder, demoMode, cashfreeMode } from './_cashfree.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  try {
    if (liveButNotReady) return res.status(503).json({ error: 'Online ordering is not available right now. Please call the outlet.' });
    // Generous per network (a whole campus can share one address), tight per mobile number.
    await limit(`order:ip:${callerIp(req)}`, 60, 600);
    if (req.body?.agreed !== true) throw new BadRequest('Please tick the box to confirm you have read the order terms.');
    const order = priceOrder(req.body, new Date(), (await menuNow()).items);
    await limit(`order:phone:${order.phone}`, 6, 1800, 'Too many orders started from this mobile number. Please wait 30 minutes or call the outlet.');
    const shop = await shopState();
    if (shop.paused) throw new BadRequest('We are not taking pre-orders right now. Please check again later.');
    if (shop.full.includes(order.drop_id)) throw new BadRequest('That run is full for today. Please try again tomorrow.');
    const gone = order.items.filter((i) => shop.soldOut.includes(i.id));
    if (gone.length) throw new BadRequest(`Sold out for now: ${gone.map((i) => i.name).join(', ')}. Please remove it and try again.`);
    if (req.body.coupon) {
      const c = await couponFor(req.body.coupon, order.items, order.phone);
      if (c.error) throw new BadRequest(c.error);
      order.coupon_code = c.code;
      order.discount = c.discount;
      order.amount = billFor(order.subtotal, c.discount).total;
    }
    const id = newOrderId(order.service_date, order.drop_id);
    await insertOrder({ id, ...order });

    if (demoMode) {
      if (await setStatus(id, 'paid')) await notifyPaid({ id, ...order });
      return res.status(200).json({ orderId: id, demo: true });
    }
    const origin = baseUrl(req);
    const paymentSessionId = await createCashfreeOrder({
      id, amount: order.amount, phone: order.phone, name: order.name,
      returnUrl: `${origin}/status?order_id=${id}`,
      notifyUrl: `${origin}/api/webhook`,
    });
    return res.status(200).json({ orderId: id, paymentSessionId, mode: cashfreeMode });
  } catch (err) {
    return fail(res, err);
  }
}
