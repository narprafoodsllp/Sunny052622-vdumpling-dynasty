import test from 'node:test';
import assert from 'node:assert/strict';
import { newOrderId, baseUrl } from '../api/_lib.js';
import { knownPushService } from '../api/_push.js';
import { updateSetting, getSetting, hit, hitsSoFar, clearHits } from '../api/_store.js';

test('order numbers are long, unambiguous and do not repeat', () => {
  const ids = new Set(Array.from({ length: 2000 }, () => newOrderId('2026-12-10', 'centurion')));
  assert.equal(ids.size, 2000);
  for (const id of [...ids].slice(0, 50)) {
    assert.match(id, /^VDD-20261210-centurion-[2-9A-HJ-NP-Z]{12}$/);
    assert.ok(id.length <= 45, 'fits the payment provider limit');
  }
});

test('alert registration accepts only real push services', () => {
  assert.ok(knownPushService('https://fcm.googleapis.com/fcm/send/abc'));
  assert.ok(knownPushService('https://web.push.apple.com/abc'));
  assert.ok(knownPushService('https://updates.push.services.mozilla.com/wpush/v2/abc'));
  assert.ok(knownPushService('https://wns2-pn1p.notify.windows.com/w/?token=abc'));
  for (const bad of ['http://fcm.googleapis.com/x', 'https://internal.example/x', 'https://fcm.googleapis.com.evil.example/x', 'https://evil.example/fcm.googleapis.com', 'https://169.254.169.254/x', 'https://user@fcm.googleapis.com/x', 'https://fcm.googleapis.com:8443/x', 'not a url', ''])
    assert.ok(!knownPushService(bad), bad);
});

test('payment return links only ever point at our own site', () => {
  assert.equal(baseUrl({ headers: { host: 'order.narprafoods.com' } }), 'https://order.narprafoods.com');
  assert.equal(baseUrl({ headers: { 'x-forwarded-host': 'evil.example', host: 'evil.example' } }), 'https://order.narprafoods.com');
  assert.equal(baseUrl({ headers: { host: 'my-preview-abc.vercel.app' } }), 'https://my-preview-abc.vercel.app');
});

test('request counting and settings updates', async () => {
  assert.equal(await hit('t:a', 60), 1);
  assert.equal(await hit('t:a', 60), 2);
  assert.equal(await hitsSoFar('t:a'), 2);
  await clearHits('t:a');
  assert.equal(await hitsSoFar('t:a'), 0);
  await updateSetting('t:list', [], (l) => [...l, 1]);
  await updateSetting('t:list', [], (l) => [...l, 2]);
  assert.deepEqual(await getSetting('t:list', []), [1, 2]);
});
