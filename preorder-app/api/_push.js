// Web push: a phone-style notification on every device where staff turned on
// "order alerts", even when the browser is in the background. Nothing is sent
// unless both VAPID keys are set. A failed push never breaks an order.
import webpush from 'web-push';
import { DROPS } from '../shared/config.js';
import { formatTime } from '../shared/slots.js';
import { getSetting, updateSetting } from './_store.js';

const env = process.env;
export const pushOn = () => Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY);
export const pushPublicKey = () => (pushOn() ? env.VAPID_PUBLIC_KEY : '');
const MAX_DEVICES = 20;

// Only the alert services that browsers and phones really use.
const PUSH_HOSTS = /(^|\.)(fcm\.googleapis\.com|android\.googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/i;
export function knownPushService(endpoint) {
  try { const u = new URL(endpoint); return u.protocol === 'https:' && !u.port && !u.username && PUSH_HOSTS.test(u.hostname); } catch { return false; }
}
const validSub = (s) => s && typeof s.endpoint === 'string' && s.endpoint.length < 1000 && knownPushService(s.endpoint)
  && typeof s.keys?.p256dh === 'string' && typeof s.keys?.auth === 'string';

export async function addDevice(sub) {
  if (!validSub(sub)) return false;
  await updateSetting('pushSubs', [], (list) => [...list.filter((x) => x.endpoint !== sub.endpoint),
    { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth }, at: new Date().toISOString() }].slice(-MAX_DEVICES));
  return true;
}

export async function removeDevice(endpoint) {
  await updateSetting('pushSubs', [], (list) => list.filter((x) => x.endpoint !== endpoint));
}

export async function sendToAll(message) {
  if (!pushOn()) return 0;
  const list = (await getSetting('pushSubs', [])).filter((x) => knownPushService(x.endpoint));
  if (!list.length) return 0;
  const options = {
    vapidDetails: { subject: env.VAPID_SUBJECT || env.PUBLIC_BASE_URL || 'https://order.narprafoods.com', publicKey: env.VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY },
    TTL: 600, urgency: 'high', timeout: 4000,
  };
  const body = JSON.stringify({ ...message, url: '/staff' });
  const gone = [];
  let sent = 0;
  await Promise.all(list.map(async (sub) => {
    try { await webpush.sendNotification(sub, body, options); sent += 1; }
    catch (err) {
      // 404 or 410 means the device turned alerts off or cleared the browser.
      if (err?.statusCode === 404 || err?.statusCode === 410) gone.push(sub.endpoint);
      else console.error('push failed', err?.statusCode, err?.message);
    }
  }));
  if (gone.length) await updateSetting('pushSubs', [], (now) => now.filter((x) => !gone.includes(x.endpoint)));
  return sent;
}

export function newOrderMessage(order) {
  const d = DROPS.find((x) => x.id === order.drop_id);
  const items = order.items.map((i) => `${i.qty} x ${i.name}`).join(', ');
  return { title: `New order · ${d ? `${d.name} ${formatTime(d.time)}` : order.drop_id}`, body: `${order.name} · ₹${order.amount} · ${items}`.slice(0, 180), tag: 'vdd-new-order' };
}

// Orders that are paid but still not accepted, old enough to remind about.
export function overdue(orders, now = Date.now(), afterMs = 50000, untilMs = 30 * 60000) {
  return orders.filter((o) => o.kitchen_status === 'new' && o.paid_at && now - new Date(o.paid_at).getTime() >= afterMs && now - new Date(o.paid_at).getTime() <= untilMs);
}

export function reminderMessage(count) {
  return { title: count === 1 ? '1 order is still waiting' : `${count} orders are still waiting`, body: 'Open the kitchen screen and accept.', tag: 'vdd-new-order' };
}
