import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCoupon, cleanCoupon, normaliseCode } from './coupon.js';
import { billFor } from './bill.js';

const momo = { price: 115, qty: 2, category: 'Momo' };       // 230
const starter = { price: 195, qty: 1, category: 'Starters' }; // 195
const base = { code: 'IIT10', type: 'percent', value: 10, maxOff: 0, minOrder: 0, expires: '2026-12-31', excludeMomo: true, oncePerPhone: true, active: true };

test('percent code skips Mo:Mo by default', () => {
  assert.deepEqual(applyCoupon(base, [momo, starter], '2026-12-10'), { discount: 19, error: '' }); // 10% of 195
});
test('Mo:Mo-only cart gets nothing from a Mo:Mo-excluded code', () => {
  assert.equal(applyCoupon(base, [momo], '2026-12-10').discount, 0);
});
test('code that includes Mo:Mo discounts the whole bill, capped', () => {
  assert.equal(applyCoupon({ ...base, excludeMomo: false, maxOff: 30 }, [momo, starter], '2026-12-10').discount, 30); // 42 capped
});
test('flat code never exceeds what is eligible', () => {
  assert.equal(applyCoupon({ ...base, type: 'flat', value: 300 }, [momo, starter], '2026-12-10').discount, 195);
});
test('expired, inactive, below minimum and missing codes are refused', () => {
  assert.equal(applyCoupon(base, [starter], '2027-01-01').discount, 0);
  assert.equal(applyCoupon({ ...base, active: false }, [starter], '2026-12-10').discount, 0);
  assert.match(applyCoupon({ ...base, minOrder: 300 }, [starter], '2026-12-10').error, /₹300/);
  assert.equal(applyCoupon(undefined, [starter], '2026-12-10').discount, 0);
});
test('last valid day still works', () => {
  assert.equal(applyCoupon(base, [starter], '2026-12-31').discount, 19);
});
test('GST is charged after the discount', () => {
  assert.deepEqual(billFor(425, 19), { subtotal: 425, discount: 19, taxable: 406, cgst: 10.15, sgst: 10.15, gst: 20.3, roundOff: -0.3, total: 426 });
});
test('cleanCoupon validates admin input', () => {
  assert.equal(cleanCoupon({ code: ' iit-10 ', type: 'percent', value: 10, expires: '2026-12-31' }).coupon.code, 'IIT10');
  assert.ok(cleanCoupon({ code: 'X', value: 10, expires: '2026-12-31' }).error);
  assert.ok(cleanCoupon({ code: 'BIG', type: 'percent', value: 90, expires: '2026-12-31' }).error);
  assert.ok(cleanCoupon({ code: 'NODATE', value: 10 }).error);
  assert.equal(normaliseCode('a b-c!'), 'ABC');
});
