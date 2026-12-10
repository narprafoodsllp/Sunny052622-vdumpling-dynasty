import test from 'node:test';
import assert from 'node:assert/strict';
import { dayReport, trends } from './reports.js';

const order = (o) => ({ drop_id: 'iit', phone: '9000000001', discount: 0, kitchen_status: 'delivered', ...o });
const A = order({ service_date: '2026-12-10', subtotal: 375, amount: 394, items: [{ name: 'Soup', qty: 3, price: 125 }] });
const B = order({ service_date: '2026-12-10', drop_id: 'niser', phone: '9000000002', subtotal: 470, discount: 47, amount: 444, kitchen_status: 'left_with_guard',
  items: [{ name: 'Soup', qty: 2, price: 125 }, { name: 'Momo', qty: 2, price: 110 }] });
const C = order({ service_date: '2026-12-08', subtotal: 250, amount: 263, kitchen_status: 'ready', items: [{ name: 'Momo', qty: 1, price: 250 }] });

test('day report adds up to what was collected', () => {
  const r = dayReport([A, B]);
  assert.equal(r.totals.orders, 2);
  assert.equal(r.totals.itemTotal, 845);
  assert.equal(r.totals.discount, 47);
  assert.equal(r.totals.taxable, 798);
  assert.equal(r.totals.collected, 838);
  assert.equal(Math.round((r.totals.taxable + r.totals.cgst + r.totals.sgst + r.totals.roundOff) * 100) / 100, r.totals.collected);
  assert.deepEqual([r.totals.delivered, r.totals.leftAtGate, r.totals.notHandedOver], [1, 1, 0]);
  assert.deepEqual(r.items, [{ name: 'Soup', qty: 5, amount: 625 }, { name: 'Momo', qty: 2, amount: 220 }]);
  assert.deepEqual(r.campuses.map((c) => [c.id, c.orders, c.amount]), [['niser', 1, 444], ['iit', 1, 394], ['centurion', 0, 0]]);
});

test('an empty day is all zeros', () => {
  const r = dayReport([]);
  assert.equal(r.totals.orders, 0);
  assert.equal(r.totals.collected, 0);
  assert.deepEqual(r.items, []);
});

test('trends fill empty days, group weeks from Monday, and count repeat customers', () => {
  const t = trends([A, B, C, order({ service_date: '2026-11-01', subtotal: 1, amount: 1, items: [] })], '2026-12-07', '2026-12-14');
  assert.equal(t.days.length, 8);
  assert.deepEqual(t.days.filter((d) => d.orders).map((d) => [d.date, d.orders, d.amount]), [['2026-12-08', 1, 263], ['2026-12-10', 2, 838]]);
  assert.deepEqual(t.weeks.map((w) => [w.start, w.orders, w.amount]), [['2026-12-07', 3, 1101], ['2026-12-14', 0, 0]]);
  assert.deepEqual(t.totals, { orders: 3, amount: 1101, average: 367, customers: 2, repeatCustomers: 1, daysWithOrders: 2 });
  assert.equal(t.topItems[0].name, 'Soup');
});
