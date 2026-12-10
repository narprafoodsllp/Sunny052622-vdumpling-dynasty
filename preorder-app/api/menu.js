import { allItems, allCategories, editItem, resetItem, addItem, removeAdded, addCategory } from '../shared/menu.js';
import { getSetting, updateSetting } from './_store.js';
import { requireStaff } from './_auth.js';
import { audit } from './_staffStore.js';
import { fail } from './_lib.js';

// Owners only: the Jatni pre-order menu. The main website is not touched.
// POST { item: { id, price?, name?, description?, hidden? } } | { reset: id } |
//      { add: { name, price, category, isVeg, description } } | { remove: id } | { category: label }
export default async function handler(req, res) {
  try {
    const me = await requireStaff(req, res, 'menu');
    if (!me) return undefined;
    let edits = await getSetting('menuEdits', null);
    if (req.method === 'POST') {
      const b = req.body || {};
      let r;
      let before = null;
      const apply = (current) => {
        before = b.item ? allItems(current).find((m) => m.id === Number(b.item.id)) : null;
        r = b.item ? editItem(current, b.item) : b.reset !== undefined ? resetItem(current, b.reset) : b.add ? addItem(current, b.add)
          : b.remove !== undefined ? removeAdded(current, b.remove) : typeof b.category === 'string' ? addCategory(current, b.category) : { error: 'Bad request.' };
        return r.error ? current : r.edits;
      };
      edits = await updateSetting('menuEdits', null, apply);
      if (r.error) return res.status(400).json({ error: r.error });
      if (b.item) await audit(me, 'menu item changed', { name: before?.name, ...(b.item.price !== undefined ? { from: before?.price, to: r.item.price } : {}), ...(b.item.hidden !== undefined ? { hidden: b.item.hidden === true } : {}) });
      else if (b.add) await audit(me, 'menu item added', { name: r.item.name, price: r.item.price });
      else if (b.remove !== undefined) await audit(me, 'menu item deleted', { item: Number(b.remove) });
      else if (b.reset !== undefined) await audit(me, 'menu item reset', { item: Number(b.reset) });
      else await audit(me, 'menu category added', { name: b.category });
    }
    return res.status(200).json({ items: allItems(edits), categories: allCategories(edits) });
  } catch (err) {
    return fail(res, err);
  }
}
