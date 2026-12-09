import { priceOrder, newOrderId, baseUrl, fail, shopState, BadRequest } from './_lib.js';
import { insertOrder, setStatus } from './_store.js';
import { createCashfreeOrder, demoMode, cashfreeMode } from './_cashfree.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  try {
    if (req.body?.agreed !== true) throw new BadRequest('Please tick the box to confirm you have read the order terms.');
    const order = priceOrder(req.body);
    const shop = await shopState();
    if (shop.paused) throw new BadRequest('We are not taking pre-orders right now. Please check again later.');
    if (shop.full.includes(order.drop_id)) throw new BadRequest('That run is full. Please choose another campus run or try tomorrow.');
    const id = newOrderId(order.service_date, order.drop_id);
    await insertOrder({ id, ...order });

    if (demoMode) {
      await setStatus(id, 'paid');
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
