import test from 'node:test';
import assert from 'node:assert/strict';
import { billFor } from './bill.js';

test('5% GST split into CGST and SGST', () => {
  assert.deepEqual(billFor(345), { subtotal: 345, discount: 0, taxable: 345, cgst: 8.63, sgst: 8.63, gst: 17.26, roundOff: -0.26, total: 362 });
});
test('round numbers need no round-off', () => {
  assert.deepEqual(billFor(400), { subtotal: 400, discount: 0, taxable: 400, cgst: 10, sgst: 10, gst: 20, roundOff: 0, total: 420 });
});
test('rounds up when paise are 50 or more', () => {
  const b = billFor(250);
  assert.equal(b.total, 263); // 250 + 6.25 + 6.25 = 262.50
  assert.equal(b.roundOff, 0.5);
});
