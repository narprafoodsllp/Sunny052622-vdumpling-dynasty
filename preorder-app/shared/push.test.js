import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import webpush from 'web-push';
import { overdue, reminderMessage, newOrderMessage } from '../api/_push.js';
import { makeVapidKeys } from '../src/vapid.js';

const now = Date.parse('2026-12-10T13:00:00+05:30');
const ago = (s) => new Date(now - s * 1000).toISOString();

test('only paid, unaccepted orders between 50 seconds and 30 minutes old are reminded', () => {
  const orders = [
    { id: 'a', kitchen_status: 'new', paid_at: ago(10) },
    { id: 'b', kitchen_status: 'new', paid_at: ago(70) },
    { id: 'c', kitchen_status: 'accepted', paid_at: ago(70) },
    { id: 'd', kitchen_status: 'new', paid_at: ago(31 * 60) },
    { id: 'e', kitchen_status: 'new', paid_at: null },
  ];
  assert.deepEqual(overdue(orders, now).map((o) => o.id), ['b']);
});

test('messages', () => {
  assert.equal(reminderMessage(1).title, '1 order is still waiting');
  assert.equal(reminderMessage(3).title, '3 orders are still waiting');
  const m = newOrderMessage({ drop_id: 'iit', name: 'Asha', amount: 394, items: [{ qty: 3, name: 'Veg Momo' }] });
  assert.equal(m.title, 'New order · IIT Bhubaneswar 7:00 PM');
  assert.equal(m.body, 'Asha · ₹394 · 3 x Veg Momo');
});

test('keys made in the browser are accepted by the push library', async () => {
  const keys = await makeVapidKeys();
  assert.equal(Buffer.from(keys.publicKey, 'base64url').length, 65);
  assert.equal(Buffer.from(keys.privateKey, 'base64url').length, 32);
  const device = crypto.createECDH('prime256v1'); device.generateKeys();
  const sub = { endpoint: 'https://push.example.test/abc', keys: { p256dh: device.getPublicKey('base64url'), auth: crypto.randomBytes(16).toString('base64url') } };
  const req = webpush.generateRequestDetails(sub, JSON.stringify({ title: 't' }), { vapidDetails: { subject: 'https://order.narprafoods.com', ...keys }, TTL: 600 });
  assert.match(req.headers.Authorization, /^vapid t=/);
  assert.ok(req.body.length > 0);
});
