// The Jatni pre-order menu = the menu copied from the main website at build
// time, plus the owner's edits kept in the database. Edits apply to this app
// only; the main website is never changed from here.
//
// edits = { items: { [id]: { price?, name?, description?, hidden? } },
//           added: [{ id, name, description, category, price, isVeg }],
//           categories: [{ id, label }] }
import { MENU_ITEMS, MENU_CATEGORIES, CATEGORY_LABELS } from './menuData.js';
import { EXCLUDED_CATEGORIES } from './config.js';

export const FIRST_ADDED_ID = 10001;
export const emptyEdits = () => ({ items: {}, added: [], categories: [] });
const tidy = (e) => ({ items: { ...(e?.items || {}) }, added: [...(e?.added || [])], categories: [...(e?.categories || [])] });

export function allCategories(edits) {
  const base = MENU_CATEGORIES.filter((c) => !EXCLUDED_CATEGORIES.includes(c)).map((id) => ({ id, label: CATEGORY_LABELS[id] || id }));
  return [...base, ...tidy(edits).categories.filter((c) => !base.some((b) => b.id === c.id))];
}

// Every item with its edits applied, including hidden ones, for the admin screen.
export function allItems(edits) {
  const e = tidy(edits);
  const base = MENU_ITEMS.filter((m) => !EXCLUDED_CATEGORIES.includes(m.category)).map((m) => {
    const x = e.items[m.id];
    return x ? { ...m, ...x, hidden: x.hidden === true, edited: true, original: { name: m.name, price: m.price } } : { ...m, hidden: false, edited: false };
  });
  const added = e.added.map((m) => ({ ...m, ...(e.items[m.id] || {}), hidden: e.items[m.id]?.hidden === true, edited: false, added: true }));
  return [...base, ...added];
}

// What customers see and can order.
export function menuFor(edits) {
  const items = allItems(edits).filter((m) => !m.hidden).map(({ id, name, description, category, price, isVeg }) => ({ id, name, description: description || '', category, price, isVeg }));
  return { items, categories: allCategories(edits).filter((c) => items.some((m) => m.category === c.id)) };
}

const text = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
function priceOf(v) { const n = Number(v); return Number.isInteger(n) && n >= 1 && n <= 5000 ? n : null; }

// Change one existing item. Returns { edits } or { error }.
export function editItem(edits, input) {
  const e = tidy(edits);
  const id = Number(input?.id);
  const item = allItems(e).find((m) => m.id === id);
  if (!item) return { error: 'Unknown item.' };
  const next = { ...(e.items[id] || {}) };
  if (input.price !== undefined) { const p = priceOf(input.price); if (p === null) return { error: 'The price must be a whole number of rupees, from 1 to 5000.' }; next.price = p; }
  if (input.name !== undefined) { const n = text(input.name, 60); if (n.length < 2) return { error: 'The name is too short.' }; next.name = n; }
  if (input.description !== undefined) next.description = text(input.description, 200);
  if (input.hidden !== undefined) next.hidden = input.hidden === true;
  e.items[id] = next;
  return { edits: e, item: { ...item, ...next } };
}

// Put a website item back to how the website has it.
export function resetItem(edits, id) {
  const e = tidy(edits);
  delete e.items[Number(id)];
  return { edits: e };
}

export function addItem(edits, input) {
  const e = tidy(edits);
  const name = text(input?.name, 60);
  const price = priceOf(input?.price);
  const isVeg = input?.isVeg === 'egg' ? 'egg' : input?.isVeg === true || input?.isVeg === 'true';
  if (name.length < 2) return { error: 'Enter the item name.' };
  if (price === null) return { error: 'The price must be a whole number of rupees, from 1 to 5000.' };
  if (!allCategories(e).some((c) => c.id === input?.category)) return { error: 'Choose a category.' };
  if (allItems(e).some((m) => m.name.toLowerCase() === name.toLowerCase())) return { error: 'An item with this name already exists.' };
  if (e.added.length >= 200) return { error: 'Too many added items.' };
  const id = Math.max(FIRST_ADDED_ID - 1, ...e.added.map((m) => m.id)) + 1;
  const item = { id, name, description: text(input?.description, 200), category: input.category, price, isVeg };
  e.added.push(item);
  return { edits: e, item };
}

export function removeAdded(edits, id) {
  const e = tidy(edits);
  if (!e.added.some((m) => m.id === Number(id))) return { error: 'Only items added here can be deleted. Hide a website item instead.' };
  e.added = e.added.filter((m) => m.id !== Number(id));
  delete e.items[Number(id)];
  return { edits: e };
}

export function addCategory(edits, label) {
  const e = tidy(edits);
  const clean = text(label, 30);
  if (clean.length < 2) return { error: 'Enter the category name.' };
  if (allCategories(e).some((c) => c.id.toLowerCase() === clean.toLowerCase() || c.label.toLowerCase() === clean.toLowerCase())) return { error: 'That category already exists.' };
  if (e.categories.length >= 30) return { error: 'Too many added categories.' };
  e.categories.push({ id: clean, label: clean });
  return { edits: e };
}
