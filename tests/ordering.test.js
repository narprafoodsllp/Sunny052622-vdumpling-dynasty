// Checks online-ordering facts per outlet (run `npm run build` first).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { OUTLETS, ACTIVE_OUTLETS, canOrderOnline } from '../src/data/outlets.js';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const page = (id) => readFileSync(join(dist, 'outlets', `${id}.html`), 'utf8');
const jatni = OUTLETS.find((o) => o.id === 'jatni');

test('Jatni stays a visible, open outlet', () => {
  assert.ok(ACTIVE_OUTLETS.includes(jatni));
  assert.ok(page('jatni').includes('Kolkata Sweet Lane'));
  for (const list of ['outlets.html', 'contact.html', 'index.html']) {
    assert.ok(readFileSync(join(dist, list), 'utf8').includes('Jatni'), list);
  }
});

test('Jatni online ordering is off, and says so with a way to order', () => {
  assert.equal(canOrderOnline(jatni), false);
  const html = page('jatni');
  assert.ok(html.includes(jatni.orderingNote.replace(/'/g, '&#x27;')) || html.includes(jatni.orderingNote));
  assert.ok(!/>\s*(<svg[\s\S]*?<\/svg>)?\s*Order online\s*</.test(html), 'no Order online button');
  assert.ok(html.includes(`tel:${jatni.phone}`));
});

test('switching Jatni on needs only a link and the flag', () => {
  const live = { ...jatni, orderUrl: 'https://example.com/order', orderingEnabled: true };
  assert.equal(canOrderOnline(live), true);
  assert.equal(canOrderOnline({ ...live, orderingEnabled: false }), false, 'flag off wins');
  assert.equal(canOrderOnline({ ...live, orderUrl: null }), false, 'no link, no ordering');
  assert.equal(canOrderOnline({ ...live, comingSoon: true }), false);
});

test('the other four outlets each show their own Order online link', () => {
  for (const outlet of ACTIVE_OUTLETS.filter((o) => o.id !== 'jatni')) {
    assert.equal(canOrderOnline(outlet), true, outlet.id);
    assert.match(outlet.orderUrl, /^https:\/\/[a-z0-9-]+\.petpooja\.com\/menu$/);
    const html = page(outlet.id);
    assert.ok(html.includes(`href="${outlet.orderUrl}"`), `${outlet.id} order link`);
    assert.ok(html.includes('Order online'));
  }
});

test('the Outlets menu item opens the outlets page', () => {
  const home = readFileSync(join(dist, 'index.html'), 'utf8');
  assert.match(home, /<a[^>]+href="\/outlets"[^>]*>(?:(?!<\/a>)[\s\S])*Outlets/);
});
