// WhatsApp Cloud API template messages. Two approved utility templates are
// used; their wording lives in Meta's WhatsApp Manager and must match the
// number and order of the values built here (see README).
import { DROPS } from './config.js';
import { formatTime } from './slots.js';

// Template values may not contain new lines, tabs or long runs of spaces.
export const clean = (v, max = 200) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max) || '-';

// Indian mobile numbers are stored as 10 digits; WhatsApp wants 91XXXXXXXXXX.
export function waNumber(phone) {
  const d = String(phone || '').replace(/\D/g, '');
  if (d.length === 10) return `91${d}`;
  if (d.length === 12 && d.startsWith('91')) return d;
  return '';
}

export const managerNumbers = (list) => [...new Set(String(list || '').split(',').map(waNumber).filter(Boolean))];

export function templatePayload(to, name, lang, values) {
  return {
    messaging_product: 'whatsapp', to, type: 'template',
    template: { name, language: { code: lang }, components: [{ type: 'body', parameters: values.map((v) => ({ type: 'text', text: clean(v) })) }] },
  };
}

const dropOf = (order) => DROPS.find((d) => d.id === order.drop_id);
export const shortId = (order) => String(order.id).slice(-6).toUpperCase();

// To the customer when the kitchen accepts: name, order number, gate, time, status link.
export function acceptedValues(order, statusUrl) {
  const d = dropOf(order);
  return [String(order.name).trim().split(/\s+/)[0], shortId(order), d?.point || order.drop_id, d ? formatTime(d.time) : '', statusUrl];
}

// To the managers for every paid order: order number, campus, time, customer, mobile, items, amount.
export function newOrderValues(order) {
  const d = dropOf(order);
  const items = order.items.map((i) => `${i.qty} x ${i.name}`).join(', ');
  return [shortId(order), d?.name || order.drop_id, d ? formatTime(d.time) : '', order.name, order.phone, clean(items, 600), String(order.amount)];
}
