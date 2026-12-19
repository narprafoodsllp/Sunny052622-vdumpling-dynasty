import { test } from 'node:test';
import assert from 'node:assert/strict';
import { actionFor, publicPage } from '../src/vddActions.js';

test('only recognised customer destinations map to actions', () => {
  assert.equal(actionFor('tel:+910000000000'), 'call_click');
  assert.equal(actionFor('https://www.google.com/maps/search/?q=test'), 'directions_click');
  assert.equal(actionFor('https://maps.app.goo.gl/sample'), 'directions_click');
  assert.equal(actionFor('https://www.swiggy.com/foo?source=test'), 'swiggy_click');
  assert.equal(actionFor('https://zomato.com/foo'), 'zomato_click');
  for (const value of [null, 'bad', 'https://swiggy.com.example.org','https://example.org/?q=zomato.com','mailto:test@example.org']) {
    assert.equal(actionFor(value), null);
  }
});
test('only public routes qualify', () => {
  const routes = ['/', '/menu', '/outlets/patia'];
  for (const path of ['/admin','/menu?mobile=123','/vdd-elite','/scan-and-order','/unknown']) assert.equal(publicPage(path,routes),null);
  assert.equal(publicPage('/outlets/patia',routes),'/outlets/patia');
});
