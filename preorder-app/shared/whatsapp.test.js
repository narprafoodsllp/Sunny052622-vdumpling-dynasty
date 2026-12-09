import test from 'node:test';
import assert from 'node:assert/strict';
import { waNumber, managerNumbers, templatePayload, acceptedValues, newOrderValues, clean } from './whatsapp.js';

const order = { id: 'vdd_20261210_ab12cd', drop_id: 'iit', name: 'Asha  Rao', phone: '9876543210', amount: 444,
  items: [{ name: 'Veg Steam Momo [5 Pcs]', qty: 2 }, { name: 'Chicken\nThukpa', qty: 1 }] };

test('mobile numbers become 91XXXXXXXXXX, anything else is dropped', () => {
  assert.equal(waNumber('9876543210'), '919876543210');
  assert.equal(waNumber('+91 98765 43210'), '919876543210');
  assert.equal(waNumber('12345'), '');
  assert.deepEqual(managerNumbers(' 9876543210, +919876543210 ,bad, 9000000001'), ['919876543210', '919000000001']);
  assert.deepEqual(managerNumbers(undefined), []);
});

test('values are single-line and never empty', () => {
  assert.equal(clean('a\n b\t\tc   d'), 'a b c d');
  assert.equal(clean(''), '-');
});

test('customer message: first name, order number, gate, time, link', () => {
  assert.deepEqual(acceptedValues(order, 'https://x.test/status?order_id=1'), ['Asha', 'AB12CD', 'IIT main gate', '7:00 PM', 'https://x.test/status?order_id=1']);
});

test('manager message: seven values with items on one line', () => {
  const v = newOrderValues(order);
  assert.equal(v.length, 7);
  assert.equal(v[5], '2 x Veg Steam Momo [5 Pcs], 1 x Chicken Thukpa');
  assert.equal(v[6], '444');
});

test('payload matches the Cloud API template shape', () => {
  const p = templatePayload('919876543210', 'vdd_order_accepted', 'en', ['a', 'b']);
  assert.equal(p.messaging_product, 'whatsapp');
  assert.equal(p.type, 'template');
  assert.deepEqual(p.template.language, { code: 'en' });
  assert.deepEqual(p.template.components[0].parameters, [{ type: 'text', text: 'a' }, { type: 'text', text: 'b' }]);
});
