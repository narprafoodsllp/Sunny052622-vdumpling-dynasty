// Backup alert for a new paid order: a message to a Telegram group that the
// owner and managers are in. Does nothing unless both variables are set.
import { DROPS } from '../shared/config.js';
import { formatTime } from '../shared/slots.js';

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHAT = process.env.TELEGRAM_CHAT_ID;

export async function notifyPaid(order) {
  if (!TOKEN || !CHAT || !order) return;
  const drop = DROPS.find((d) => d.id === order.drop_id);
  const lines = [
    `New paid pre-order: ${drop ? `${drop.name}, ${formatTime(drop.time)}` : order.drop_id} on ${order.service_date}`,
    `${order.name} · ${order.phone}${order.hostel ? ` · ${order.hostel}` : ''}`,
    ...order.items.map((i) => `${i.qty} × ${i.name}`),
    `Paid ₹${order.amount}${order.coupon_code ? ` (code ${order.coupon_code}, ₹${order.discount} off)` : ''} · Order ${order.id.slice(-6)}`,
  ];
  try {
    // An alert must never break or slow an order, so give up after 4 seconds.
    await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: CHAT, text: lines.join('\n') }),
      signal: AbortSignal.timeout(4000),
    });
  } catch (err) {
    console.error('telegram alert failed', err?.message);
  }
}
