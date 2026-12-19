import { test } from 'node:test';
import assert from 'node:assert/strict';
import { measure, stopMeasurement } from '../src/measurementClient.js';

test('single script, manual views, no raw URL, stop and remove cookies', () => {
  const scripts = [], cookies = [];
  globalThis.window = {};
  globalThis.document = {
    getElementById: id => scripts.find(s => s.id === id),
    createElement: () => ({}), head: { appendChild: s => scripts.push(s) },
    set cookie(v) { cookies.push(v); }
  };
  const origin = 'https://narprafoods.com';
  globalThis.location = { origin, pathname: '/menu', search: '?private=yes' };
  stopMeasurement();
  measure(null, origin);
  measure('/menu', 'https://example.org');
  assert.equal(scripts.length, 0);
  const send = measure('/menu', origin);
  measure('/menu', origin);
  send('directions_click');
  location.pathname = '/outlets/patia';
  send('call_click');
  measure(location.pathname, origin)('swiggy_click');
  stopMeasurement(true);
  send('call_click');
  assert.equal(scripts.length, 1);
  assert.equal(window.vddLayer[2][2].send_page_view, false);
  assert.equal(window.vddLayer[0][1].send_page_view, false);
  assert.equal(new URL(scripts[0].src).searchParams.get('l'), 'vddLayer');
  assert.equal(window.dataLayer, undefined);
  const events = window.vddLayer.filter(e => e[0] === 'event');
  assert.deepEqual(events.map(e => e[1]), ['page_view','directions_click','page_view','swiggy_click']);
  assert.equal(events[3][2].vdd_outlet, 'patia');
  assert.ok(!JSON.stringify(window.vddLayer).includes('private'));
  assert.equal(cookies.length, 2);
  assert.ok(window['ga-disable-G-VH8CM5EP7D']);
});
