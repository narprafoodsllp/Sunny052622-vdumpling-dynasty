import { useEffect, useState } from 'react';
import { api } from './lib.js';
import { makeVapidKeys } from './vapid.js';

const BLANK = { code: '', type: 'percent', value: '', maxOff: '', minOrder: '', expires: '', excludeMomo: true, oncePerPhone: true };

// Owner screen: open /admin?key=... (the ADMIN_KEY, not the kitchen key).
export default function AdminPage() {
  const key = new URLSearchParams(window.location.search).get('key') || '';
  const url = `/api/admin?key=${encodeURIComponent(key)}`;
  const [coupons, setCoupons] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [vapid, setVapid] = useState(null);

  useEffect(() => { api(url).then((d) => setCoupons(d.coupons)).catch((e) => setError(e.message)); }, [url]);

  async function send(body, done) {
    setError(''); setNote('');
    try {
      const d = await api(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      setCoupons(d.coupons); setNote(done);
      return true;
    } catch (e) { setError(e.message); return false; }
  }

  async function save(e) {
    e.preventDefault();
    if (await send({ coupon: form }, `Code ${form.code.toUpperCase()} saved.`)) setForm(BLANK);
  }

  if (coupons === null) return <p className={`p-6 ${error ? 'text-red-800' : 'text-neutral-600'}`} role={error ? 'alert' : undefined}>{error || 'Loading…'}</p>;

  const field = 'mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-base';
  return (
    <div className="mx-auto max-w-2xl p-4">
      <h1 className="text-xl font-bold">Coupon codes</h1>
      {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
      {note && <p role="status" className="mt-3 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-900">{note}</p>}

      <section className="mt-4 rounded-xl border border-neutral-200 bg-white p-4">
        {coupons.length === 0 ? <p className="text-sm text-neutral-600">No codes yet. Add the first one below.</p> : (
          <ul className="divide-y divide-neutral-100">
            {coupons.map((c) => (
              <li key={c.code} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span>
                  <span className="font-mono text-base font-bold">{c.code}</span>{' '}
                  {c.type === 'flat' ? `₹${c.value} off` : `${c.value}% off`}{c.maxOff ? `, up to ₹${c.maxOff}` : ''}{c.minOrder ? `, on ₹${c.minOrder}+` : ''}
                  <span className="block text-neutral-600">Until {c.expires} · {c.excludeMomo ? 'not on Mo:Mo' : 'includes Mo:Mo'} · {c.oncePerPhone ? 'once per mobile number' : 'unlimited use'}</span>
                </span>
                <button onClick={() => send({ remove: c.code }, `Code ${c.code} removed.`)} className="rounded-lg border border-neutral-300 px-3 py-1.5 font-semibold">Remove</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <form onSubmit={save} className="mt-5 rounded-xl border border-neutral-200 bg-white p-4">
        <h2 className="text-lg font-bold">Add a code</h2>
        <p className="text-sm text-neutral-600">Saving a code that already exists replaces it.</p>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block text-sm font-medium">Code
            <input required minLength={3} maxLength={20} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className={`${field} font-mono uppercase`} />
          </label>
          <label className="block text-sm font-medium">Type
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className={field}>
              <option value="percent">Percentage off</option>
              <option value="flat">Flat rupees off</option>
            </select>
          </label>
          <label className="block text-sm font-medium">{form.type === 'flat' ? 'Rupees off' : 'Percent off (up to 50)'}
            <input required type="number" min="1" max={form.type === 'flat' ? 500 : 50} value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} className={field} />
          </label>
          <label className="block text-sm font-medium">Most it can take off, in rupees <span className="font-normal text-neutral-500">(optional)</span>
            <input type="number" min="0" value={form.maxOff} onChange={(e) => setForm({ ...form, maxOff: e.target.value })} className={field} />
          </label>
          <label className="block text-sm font-medium">Minimum order before GST <span className="font-normal text-neutral-500">(optional)</span>
            <input type="number" min="0" value={form.minOrder} onChange={(e) => setForm({ ...form, minOrder: e.target.value })} className={field} />
          </label>
          <label className="block text-sm font-medium">Last day it works
            <input required type="date" value={form.expires} onChange={(e) => setForm({ ...form, expires: e.target.value })} className={field} />
          </label>
        </div>
        <label className="mt-3 flex items-start gap-3 text-sm">
          <input type="checkbox" checked={form.excludeMomo} onChange={(e) => setForm({ ...form, excludeMomo: e.target.checked })} className="mt-0.5 h-5 w-5 accent-[#DC143C]" />
          <span><span className="font-semibold">Do not discount Mo:Mo.</span> The code only reduces other items. Untick to discount the whole bill.</span>
        </label>
        <label className="mt-2 flex items-start gap-3 text-sm">
          <input type="checkbox" checked={form.oncePerPhone} onChange={(e) => setForm({ ...form, oncePerPhone: e.target.checked })} className="mt-0.5 h-5 w-5 accent-[#DC143C]" />
          <span><span className="font-semibold">Once per mobile number.</span> Untick to let the same student use it every time.</span>
        </label>
        <button type="submit" className="mt-4 rounded-xl bg-brand px-5 py-3 font-semibold text-white">Save code</button>
      </form>

      <section className="mt-6 rounded-xl border border-neutral-200 bg-white p-4">
        <h2 className="text-lg font-bold">Order alert keys</h2>
        <p className="mt-1 text-sm text-neutral-600">Needed once, so staff devices can get order alerts in the background. The keys are made in this browser and are not saved or sent anywhere. Add both in Vercel, then redeploy. Making a new pair later turns alerts off on every device until staff turn them on again.</p>
        <button type="button" onClick={async () => setVapid(await makeVapidKeys())} className="mt-3 rounded-lg border border-neutral-400 bg-white px-3 py-2 text-sm font-semibold">Make a new pair of keys</button>
        {vapid && (
          <dl className="mt-3 space-y-3 text-sm">
            <div><dt className="font-semibold">VAPID_PUBLIC_KEY</dt><dd className="mt-1 select-all break-all rounded bg-neutral-100 p-2 font-mono">{vapid.publicKey}</dd></div>
            <div><dt className="font-semibold">VAPID_PRIVATE_KEY (keep this secret)</dt><dd className="mt-1 select-all break-all rounded bg-neutral-100 p-2 font-mono">{vapid.privateKey}</dd></div>
          </dl>
        )}
      </section>
    </div>
  );
}
