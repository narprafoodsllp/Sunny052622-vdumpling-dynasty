import { useEffect, useMemo, useState } from 'react';
import { api } from './lib.js';

const post = (body) => api('/api/menu', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const field = 'mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base';
const BLANK = { name: '', price: '', category: '', isVeg: 'true', description: '' };

function Row({ m, onSend }) {
  const [price, setPrice] = useState(String(m.price));
  useEffect(() => setPrice(String(m.price)), [m.price]);
  const changed = price !== String(m.price);
  return (
    <tr className={`border-b border-neutral-100 ${m.hidden ? 'text-neutral-400' : ''}`}>
      <td className="py-2 pr-2">
        <span className="font-medium">{m.name}</span>
        {m.added && <span className="ml-2 rounded bg-blue-100 px-1.5 py-0.5 text-xs font-semibold text-blue-900">Added here</span>}
        {m.edited && <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-950">Changed{m.original.price !== m.price ? ` · website price ₹${m.original.price}` : ''}</span>}
        {m.hidden && <span className="ml-2 rounded bg-neutral-200 px-1.5 py-0.5 text-xs font-semibold text-neutral-700">Hidden from customers</span>}
      </td>
      <td className="py-2 pr-2">
        <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); onSend({ item: { id: m.id, price: Number(price) } }, `${m.name} is now ₹${price}.`); }}>
          <label className="sr-only" htmlFor={`p${m.id}`}>Price of {m.name} in rupees</label>
          <span aria-hidden="true">₹</span>
          <input id={`p${m.id}`} inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, '').slice(0, 4))} className="w-20 rounded-lg border border-neutral-300 px-2 py-1.5 text-right tabular-nums" />
          <button type="submit" disabled={!changed || !price} className="rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-white disabled:bg-neutral-200 disabled:text-neutral-500">Save</button>
        </form>
      </td>
      <td className="py-2 text-right">
        <span className="inline-flex flex-wrap justify-end gap-2">
          <button onClick={() => onSend({ item: { id: m.id, hidden: !m.hidden } }, m.hidden ? `${m.name} is back on the menu.` : `${m.name} is hidden from customers.`)} className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium text-ink">{m.hidden ? 'Show' : 'Hide'}</button>
          {m.edited && <button onClick={() => onSend({ reset: m.id }, `${m.name} is back to the website version.`)} className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium text-ink">Undo changes</button>}
          {m.added && <button onClick={() => window.confirm(`Delete ${m.name}? This cannot be undone.`) && onSend({ remove: m.id }, `${m.name} deleted.`)} className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium text-red-800">Delete</button>}
        </span>
      </td>
    </tr>
  );
}

// Owner screen: the Jatni pre-order menu. Nothing here changes the main website.
export default function MenuPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [find, setFind] = useState('');
  const [cat, setCat] = useState('');
  const [form, setForm] = useState(BLANK);
  const [newCat, setNewCat] = useState('');

  useEffect(() => { api('/api/menu').then(setData).catch((e) => setError(e.message)); }, []);

  async function send(body, done) {
    setError(''); setNote('');
    try { setData(await post(body)); setNote(done); return true; } catch (e) { setError(e.message); return false; }
  }

  const rows = useMemo(() => (data ? data.items.filter((m) => (!cat || m.category === cat) && m.name.toLowerCase().includes(find.trim().toLowerCase())) : []), [data, cat, find]);
  if (!data) return <p className={`p-6 ${error ? 'text-red-800' : 'text-neutral-600'}`} role={error ? 'alert' : undefined}>{error || 'Loading…'}</p>;
  const label = (id) => data.categories.find((c) => c.id === id)?.label || id;

  return (
    <div className="mx-auto max-w-4xl p-4">
      <h1 className="text-xl font-bold">Jatni pre-order menu</h1>
      <p className="mt-1 text-sm text-neutral-600">Changes here apply to this pre-order app only, straight away. The main website and Petpooja are not changed. Orders already paid keep the price they were paid at.</p>
      <div aria-live="polite">
        {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
        {note && <p role="status" className="mt-3 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-900">{note}</p>}
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <label className="block text-sm font-medium">Find an item<input value={find} onChange={(e) => setFind(e.target.value)} className={field} /></label>
        <label className="block text-sm font-medium">Category<select value={cat} onChange={(e) => setCat(e.target.value)} className={field}><option value="">All categories</option>{data.categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
      </div>

      <div className="mt-3 overflow-x-auto rounded-xl border border-neutral-200 bg-white px-4">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-neutral-300 text-left"><th className="py-2 font-medium">Item</th><th className="py-2 font-medium">Price before GST</th><th className="py-2 text-right font-medium">Actions</th></tr></thead>
          {data.categories.filter((c) => rows.some((m) => m.category === c.id)).map((c) => (
            <tbody key={c.id}>
              <tr><th colSpan={3} scope="colgroup" className="bg-neutral-100 px-2 py-1 text-left text-xs font-bold uppercase tracking-wide">{c.label}</th></tr>
              {rows.filter((m) => m.category === c.id).map((m) => <Row key={m.id} m={m} onSend={send} />)}
            </tbody>
          ))}
        </table>
        {rows.length === 0 && <p className="py-4 text-sm text-neutral-600">No items match.</p>}
      </div>

      <form onSubmit={async (e) => { e.preventDefault(); if (await send({ add: { ...form, price: Number(form.price), isVeg: form.isVeg === 'egg' ? 'egg' : form.isVeg === 'true' } }, `${form.name} added to ${label(form.category)}.`)) setForm(BLANK); }} className="mt-6 rounded-xl border border-neutral-200 bg-white p-4">
        <h2 className="text-lg font-bold">Add an item</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-medium">Name<input required maxLength={60} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={field} /></label>
          <label className="block text-sm font-medium">Price before GST, in rupees<input required inputMode="numeric" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value.replace(/\D/g, '').slice(0, 4) })} className={field} /></label>
          <label className="block text-sm font-medium">Category<select required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={field}><option value="">Choose…</option>{data.categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
          <label className="block text-sm font-medium">Type<select value={form.isVeg} onChange={(e) => setForm({ ...form, isVeg: e.target.value })} className={field}><option value="true">Veg</option><option value="false">Non-veg</option><option value="egg">Egg</option></select></label>
          <label className="block text-sm font-medium sm:col-span-2">Description <span className="font-normal text-neutral-500">(optional)</span><input maxLength={200} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={field} /></label>
        </div>
        <button type="submit" className="mt-4 rounded-xl bg-brand px-4 py-3 font-semibold text-white">Add item</button>
      </form>

      <form onSubmit={async (e) => { e.preventDefault(); if (await send({ category: newCat }, `Category ${newCat.trim()} added. It shows to customers once it has an item.`)) setNewCat(''); }} className="mt-6 rounded-xl border border-neutral-200 bg-white p-4">
        <h2 className="text-lg font-bold">Add a category</h2>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <label className="block text-sm font-medium">Category name<input required maxLength={30} value={newCat} onChange={(e) => setNewCat(e.target.value)} className={field} /></label>
          <button type="submit" className="rounded-xl bg-brand px-4 py-2.5 font-semibold text-white">Add category</button>
        </div>
      </form>
    </div>
  );
}
