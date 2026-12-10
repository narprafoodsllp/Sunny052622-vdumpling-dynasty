// WhatsApp messages through Meta's Cloud API: one to the customer when the
// kitchen accepts the order, one to the managers for every paid order.
// Nothing is sent unless the token and phone number id are set, and a failed
// message never breaks or slows an order.
import { pushOn, sendToAll, newOrderMessage } from './_push.js';
import { templatePayload, waNumber, managerNumbers, acceptedValues, newOrderValues } from '../shared/whatsapp.js';

const env = process.env;
const on = () => Boolean(env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID);

async function send(to, template, values) {
  if (!to) return false;
  const url = `${env.WHATSAPP_API_BASE || 'https://graph.facebook.com'}/${env.WHATSAPP_API_VERSION || 'v24.0'}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${env.WHATSAPP_TOKEN}` },
      body: JSON.stringify(templatePayload(to, template, env.WHATSAPP_LANG || 'en', values)),
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) console.error('whatsapp send failed', template, res.status, (await res.text()).slice(0, 300));
    return res.ok;
  } catch (err) {
    console.error('whatsapp send failed', template, err?.message);
    return false;
  }
}

export async function notifyPaid(order) {
  if (!order) return;
  if (pushOn()) await sendToAll(newOrderMessage(order)).catch((err) => console.error('push failed', err?.message));
  if (!on()) return;
  const template = env.WHATSAPP_TEMPLATE_NEW_ORDER || 'vdd_new_order';
  await Promise.all(managerNumbers(env.WHATSAPP_MANAGER_NUMBERS).map((to) => send(to, template, newOrderValues(order))));
}

export async function notifyAccepted(order, origin) {
  if (!on() || !order) return;
  const statusUrl = `${origin}/status?order_id=${encodeURIComponent(order.id)}`;
  await send(waNumber(order.phone), env.WHATSAPP_TEMPLATE_ACCEPTED || 'vdd_order_accepted', acceptedValues(order, statusUrl));
}
