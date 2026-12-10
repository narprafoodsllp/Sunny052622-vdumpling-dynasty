import test from 'node:test';
import assert from 'node:assert/strict';
import { MENU_ITEMS } from './menuData.js';
import { emptyEdits, menuFor, allItems, editItem, resetItem, addItem, removeAdded, addCategory, FIRST_ADDED_ID } from './menu.js';

const first = MENU_ITEMS[0];

test('with no edits the menu is the website menu', () => {
  const m = menuFor(emptyEdits());
  assert.equal(m.items.length, MENU_ITEMS.length);
  assert.equal(m.items.find((i) => i.id === first.id).price, first.price);
  assert.deepEqual(menuFor(undefined).items.length, MENU_ITEMS.length);
});

test('a price change applies, shows the original, and can be reset', () => {
  let { edits } = editItem(emptyEdits(), { id: first.id, price: first.price + 10 });
  assert.equal(menuFor(edits).items.find((i) => i.id === first.id).price, first.price + 10);
  const row = allItems(edits).find((i) => i.id === first.id);
  assert.ok(row.edited && row.original.price === first.price);
  ({ edits } = resetItem(edits, first.id));
  assert.equal(menuFor(edits).items.find((i) => i.id === first.id).price, first.price);
});

test('bad prices and names are refused', () => {
  for (const price of [0, -5, 12.5, 'abc', 6000, '']) assert.ok(editItem(emptyEdits(), { id: first.id, price }).error, String(price));
  assert.ok(editItem(emptyEdits(), { id: first.id, name: 'x' }).error);
  assert.ok(editItem(emptyEdits(), { id: 999999, price: 10 }).error);
});

test('a hidden item leaves the customer menu but stays on the admin list', () => {
  const { edits } = editItem(emptyEdits(), { id: first.id, hidden: true });
  assert.ok(!menuFor(edits).items.some((i) => i.id === first.id));
  assert.ok(allItems(edits).find((i) => i.id === first.id).hidden);
});

test('new category and new item', () => {
  let r = addCategory(emptyEdits(), '  Winter  Specials ');
  assert.equal(r.edits.categories[0].label, 'Winter Specials');
  assert.ok(addCategory(r.edits, 'winter specials').error);
  assert.ok(addCategory(r.edits, 'Momo').error);
  assert.ok(!menuFor(r.edits).categories.some((c) => c.id === 'Winter Specials'), 'empty category is not shown to customers');
  const a = addItem(r.edits, { name: 'Hot Chocolate', price: '80', category: 'Winter Specials', isVeg: true, description: ' Warm ' });
  assert.equal(a.item.id, FIRST_ADDED_ID);
  assert.deepEqual(menuFor(a.edits).items.at(-1), { id: FIRST_ADDED_ID, name: 'Hot Chocolate', description: 'Warm', category: 'Winter Specials', price: 80, isVeg: true });
  assert.ok(menuFor(a.edits).categories.some((c) => c.id === 'Winter Specials'));
  assert.ok(addItem(a.edits, { name: 'hot chocolate', price: 80, category: 'Winter Specials' }).error, 'duplicate name');
  assert.ok(addItem(a.edits, { name: 'Tea', price: 20, category: 'Nope' }).error);
  assert.equal(addItem(a.edits, { name: 'Tea', price: 20, category: 'Beverages', isVeg: true }).item.id, FIRST_ADDED_ID + 1);
  const p = editItem(a.edits, { id: FIRST_ADDED_ID, price: 90 });
  assert.equal(menuFor(p.edits).items.at(-1).price, 90);
  assert.ok(removeAdded(a.edits, first.id).error, 'website items cannot be deleted');
  assert.ok(!menuFor(removeAdded(p.edits, FIRST_ADDED_ID).edits).items.some((i) => i.id === FIRST_ADDED_ID));
});
