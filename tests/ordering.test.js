// Checks the ordering channels: the central configuration, and that the built
// site shows only channels that are switched on (run `npm run build` first).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { OUTLETS, ACTIVE_OUTLETS } from '../src/data/outlets.js';
import {
  ORDERING_CHANNELS,
  OUTLET_ORDERING,
  getOrderingChannels,
  getOnlineChannels,
  hasChannel,
  anyOnlineOrdering,
} from '../src/config/ordering.js';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const page = (id) => readFileSync(join(dist, 'outlets', `${id}.html`), 'utf8');
const htmlFiles = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return ['assets', 'images', 'videos'].includes(name) ? [] : htmlFiles(full);
    return name.endsWith('.html') && !name.startsWith('google') ? [full] : [];
  });
const schema = (html) =>
  [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
const CHANNEL_IDS = ['petpooja', 'swiggy', 'zomato', 'whatsapp', 'call'];
const kalinga = OUTLETS.find((o) => o.id === 'kalinganagar');
const EXPECTED_SWIGGY = {
  kalinganagar: 'https://www.swiggy.com/city/bhubaneswar/vdumpling-dynasty-khandagiri-rest933384',
  patia: 'https://www.swiggy.com/city/bhubaneswar/vdumpling-dynasty-patia-rest1062897',
  saheednagar: 'https://www.swiggy.com/city/bhubaneswar/vdumpling-dynasty-sahid-nagar-rest1329516',
  cuttack: 'https://www.swiggy.com/city/cuttack/vdumpling-dynasty-cda-rest1391306',
  jatni: 'https://www.swiggy.com/city/a/a-rest1469185',
};
const enabledSwiggy = (id) => id !== 'jatni';
// Isolate channel toggle tests from production channel choices.
const baseline = Object.fromEntries(Object.entries(OUTLET_ORDERING).map(([id, settings]) => [id, { ...settings, swiggy: { ...settings.swiggy, enabled: false } }]));
const withSetting = (outletId, channel, setting) => ({
  ...baseline,
  [outletId]: { ...baseline[outletId], [channel]: setting },
});

test('every outlet has a setting for all five channels', () => {
  assert.deepEqual(Object.keys(ORDERING_CHANNELS), CHANNEL_IDS);
  assert.deepEqual(Object.keys(OUTLET_ORDERING).sort(), ACTIVE_OUTLETS.map((o) => o.id).sort());
  for (const [id, settings] of Object.entries(OUTLET_ORDERING)) {
    assert.deepEqual(Object.keys(settings).sort(), [...CHANNEL_IDS].sort(), id);
    for (const s of Object.values(settings)) assert.equal(typeof s.enabled, 'boolean');
  }
});

test('verified Swiggy storefronts and call enabled; Petpooja and other channels remain off', () => {
  for (const outlet of ACTIVE_OUTLETS) {
    const channels = getOrderingChannels(outlet);
    const ids = enabledSwiggy(outlet.id) ? ['swiggy', 'call'] : ['call'];
    assert.deepEqual(channels.map((c) => c.id), ids, outlet.id);
    assert.equal(channels.find((c) => c.id === 'call').href, `tel:${outlet.phone}`);
    assert.equal(OUTLET_ORDERING[outlet.id].swiggy.url, EXPECTED_SWIGGY[outlet.id]);
    if (enabledSwiggy(outlet.id)) assert.equal(channels.find((c) => c.id === 'swiggy').href, EXPECTED_SWIGGY[outlet.id]);
    for (const id of ['petpooja', 'zomato', 'whatsapp']) assert.equal(hasChannel(outlet, id), false, outlet.id);
  }
  assert.equal(anyOnlineOrdering(ACTIVE_OUTLETS), true);
});

test('the Petpooja links are kept for reactivation', () => {
  for (const id of ['kalinganagar', 'patia', 'saheednagar', 'cuttack']) {
    assert.match(OUTLET_ORDERING[id].petpooja.url, /^https:\/\/[a-z0-9-]+\.petpooja\.com\/menu$/);
  }
});

test('each channel switches on independently, per outlet, by configuration alone', () => {
  const cases = [
    ['petpooja', { enabled: true, url: 'https://vdumplingdynasty.petpooja.com/menu' }, 'https://vdumplingdynasty.petpooja.com/menu'],
    ['swiggy', { enabled: true, url: 'https://www.swiggy.com/restaurants/example-123' }, 'https://www.swiggy.com/restaurants/example-123'],
    ['zomato', { enabled: true, url: 'https://www.zomato.com/bhubaneswar/example' }, 'https://www.zomato.com/bhubaneswar/example'],
    ['whatsapp', { enabled: true, number: '+91 90000 00000' }, /^https:\/\/wa\.me\/919000000000\?text=/],
  ];
  for (const [channel, setting, expected] of cases) {
    const settings = withSetting('kalinganagar', channel, setting);
    const got = getOrderingChannels(kalinga, settings);
    assert.deepEqual(got.map((c) => c.id), [channel, 'call'], channel);
    if (expected instanceof RegExp) assert.match(got[0].href, expected);
    else assert.equal(got[0].href, expected);
    // other outlets are untouched
    const patia = OUTLETS.find((o) => o.id === 'patia');
    assert.deepEqual(getOrderingChannels(patia, settings).map((c) => c.id), ['call']);
  }
  const callOff = withSetting('kalinganagar', 'call', { enabled: false });
  assert.deepEqual(getOrderingChannels(kalinga, callOff), []);
});

test('a channel with no verified link is never shown, even when enabled', () => {
  const bad = [
    ['swiggy', { enabled: true, url: null }],
    ['swiggy', { enabled: true, url: 'https://swiggy.com.example.org/x' }],
    ['zomato', { enabled: true, url: 'http://www.zomato.com/x' }],
    ['petpooja', { enabled: true, url: 'https://facebook.com' }],
    ['whatsapp', { enabled: true, number: null }],
    ['whatsapp', { enabled: true, number: '12345' }],
  ];
  for (const [channel, setting] of bad) {
    const got = getOrderingChannels(kalinga, withSetting('kalinganagar', channel, setting));
    assert.deepEqual(got.map((c) => c.id), ['call'], `${channel} ${JSON.stringify(setting)}`);
  }
});

test('the built site shows no links for disabled channels or unverified storefronts', () => {
  const allowed = Object.entries(EXPECTED_SWIGGY).filter(([id]) => enabledSwiggy(id)).map(([, url]) => url);
  for (const file of htmlFiles(dist)) {
    const html = readFileSync(file, 'utf8');
    for (const match of html.matchAll(/href="(https?:\/\/[^"]+)"/g)) {
      const url = new URL(match[1]);
      const isHost = (host) => url.hostname === host || url.hostname.endsWith('.' + host);
      for (const host of ['petpooja.com', 'zomato.com', 'wa.me']) {
        assert.ok(!isHost(host), file + ' links to ' + host);
      }
      if (isHost('swiggy.com')) assert.ok(allowed.includes(match[1]), file + ' links to unverified Swiggy URL');
    }
    assert.ok(!html.includes(EXPECTED_SWIGGY.jatni), file + ' exposes unverified Jatni storefront');
  }
});

test('structured data carries exactly the enabled outlet ordering actions', () => {
  for (const outlet of ACTIVE_OUTLETS) {
    const restaurants = schema(page(outlet.id)).filter((block) => block['@type'] === 'Restaurant');
    assert.equal(restaurants.length, 1, outlet.id);
    assert.deepEqual(restaurants[0].potentialAction,
      enabledSwiggy(outlet.id) ? [{'@type': 'OrderAction', name: 'Order on Swiggy', target: EXPECTED_SWIGGY[outlet.id]}] : undefined,
      outlet.id);
  }
});

test('every outlet page lists call and only verified Swiggy ordering, and links to full menu', () => {
  for (const outlet of ACTIVE_OUTLETS) {
    const html = page(outlet.id);
    assert.ok(html.includes('tel:' + outlet.phone), outlet.id + ' phone link');
    if (enabledSwiggy(outlet.id)) {
      assert.ok(html.includes('href="' + EXPECTED_SWIGGY[outlet.id] + '"'), outlet.id + ' Swiggy link');
      assert.ok(html.includes('Order on Swiggy'), outlet.id + ' Swiggy label');
    } else {
      assert.ok(html.replace(/<[^>]+>/g, '').includes('To order from ' + outlet.area + ', call'), outlet.id + ' how to order');
    }
    assert.ok(html.includes('href="/menu"'));
  }
  assert.ok(page('jatni').includes('Kolkata Sweet Lane'));
});

test('the Outlets menu item opens the outlets page', () => {
  const home = readFileSync(join(dist, 'index.html'), 'utf8');
  assert.match(home, /<a[^>]+href="\/outlets"[^>]*>(?:(?!<\/a>)[\s\S])*Outlets/);
});

test('online channels and call are told apart', () => {
  const settings = withSetting('kalinganagar', 'swiggy', { enabled: true, url: 'https://www.swiggy.com/restaurants/example-123' });
  assert.deepEqual(getOnlineChannels(kalinga, settings).map((c) => c.id), ['swiggy']);
  assert.equal(anyOnlineOrdering([kalinga], settings), true);
});
