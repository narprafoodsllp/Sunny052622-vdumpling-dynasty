import test from 'node:test';
import assert from 'node:assert/strict';
import { can, pinProblem, cleanPhone, validPhone } from './roles.js';
import { hashSecret, verifySecret, sessionHours } from '../api/_auth.js';

test('each role can do only its own work', () => {
  assert.ok(can('kitchen', 'kitchenSteps') && !can('kitchen', 'deliverySteps') && !can('kitchen', 'coupons') && !can('kitchen', 'staff'));
  assert.ok(can('rider', 'deliverySteps') && !can('rider', 'kitchenSteps') && !can('rider', 'shopSwitches') && !can('rider', 'coupons'));
  assert.ok(can('manager', 'reports') && !can('kitchen', 'reports') && !can('rider', 'reports'));
  assert.ok(can('owner', 'menu') && !can('manager', 'menu') && !can('kitchen', 'menu'));
  assert.ok(can('manager', 'kitchenSteps') && can('manager', 'deliverySteps') && !can('manager', 'coupons') && !can('manager', 'staff'));
  assert.ok(['viewOrders', 'kitchenSteps', 'deliverySteps', 'shopSwitches', 'coupons', 'staff'].every((w) => can('owner', w)));
  assert.ok(!can('nobody', 'viewOrders') && !can(undefined, 'viewOrders') && !can('owner', 'somethingElse'));
});

test('weak PINs are refused', () => {
  for (const bad of ['12345', '1234567', 'abcdef', '111111', '123456', '654321', '']) assert.notEqual(pinProblem(bad), '', bad);
  assert.equal(pinProblem('482915'), '');
});

test('mobile numbers', () => {
  assert.equal(cleanPhone('+91 98765 43210'), '9876543210');
  assert.ok(validPhone('9876543210') && !validPhone('1234567890') && !validPhone('98765'));
});

test('PINs are stored hashed and salted, and checked correctly', async () => {
  const a = await hashSecret('482915'), b = await hashSecret('482915');
  assert.notEqual(a, b);
  assert.ok(!a.includes('482915'));
  assert.ok(await verifySecret('482915', a));
  assert.ok(!(await verifySecret('482916', a)));
  assert.ok(!(await verifySecret('482915', null)) && !(await verifySecret('482915', 'garbage')));
});

test('shared devices sign out sooner than owners', () => {
  assert.ok(sessionHours('kitchen') < sessionHours('owner'));
  assert.equal(sessionHours('rider'), sessionHours('kitchen'));
});
