// Cashfree Payment Gateway calls. The secret key stays on the server.
// Docs: https://www.cashfree.com/docs/api-reference/payments/latest/orders/create
const APP_ID = process.env.CASHFREE_APP_ID;
const SECRET = process.env.CASHFREE_SECRET_KEY;
const ENV = process.env.CASHFREE_ENV === 'production' ? 'production' : 'sandbox';
const BASE = ENV === 'production' ? 'https://api.cashfree.com/pg' : 'https://sandbox.cashfree.com/pg';
const API_VERSION = process.env.CASHFREE_API_VERSION || '2026-01-01';

export const cashfreeMode = ENV;
// Without keys the app runs in demo mode: no money moves and orders are
// marked paid straight away. Never deploy to customers in this mode.
export const demoMode = !APP_ID || !SECRET;

const headers = () => ({
  'content-type': 'application/json',
  'x-client-id': APP_ID,
  'x-client-secret': SECRET,
  'x-api-version': API_VERSION,
});

export async function createCashfreeOrder({ id, amount, phone, name, returnUrl, notifyUrl }) {
  const res = await fetch(`${BASE}/orders`, {
    method: 'POST',
    headers: { ...headers(), 'x-idempotency-key': id },
    body: JSON.stringify({
      order_id: id,
      order_amount: amount,
      order_currency: 'INR',
      customer_details: { customer_id: `c${phone}`, customer_phone: phone, customer_name: name },
      order_meta: { return_url: returnUrl, notify_url: notifyUrl },
      // Cashfree's shortest allowed window, so an abandoned checkout cannot be paid hours later.
      order_expiry_time: new Date(Date.now() + 16 * 60000).toISOString(),
      order_note: 'VDumpling Dynasty Jatni campus pre-order',
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.payment_session_id) throw new Error(`Cashfree create order failed: ${res.status} ${data.message || ''}`);
  return data.payment_session_id;
}

// Asks Cashfree directly whether an order is paid. This is the only thing
// we trust: neither the browser nor an incoming webhook can mark an order paid.
export async function cashfreeOrderStatus(id) {
  const res = await fetch(`${BASE}/orders/${encodeURIComponent(id)}`, { headers: headers() });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Cashfree get order failed: ${res.status} ${data.message || ''}`);
  return { status: data.order_status, amount: Number(data.order_amount) };
}

// Payment attempts made against an order, newest first as Cashfree returns them.
export async function cashfreePayments(id) {
  const res = await fetch(`${BASE}/orders/${encodeURIComponent(id)}/payments`, { headers: headers() });
  const data = await res.json().catch(() => []);
  if (!res.ok) throw new Error(`Cashfree get payments failed: ${res.status} ${data.message || ''}`);
  return Array.isArray(data) ? data.map((p) => p.payment_status) : [];
}
