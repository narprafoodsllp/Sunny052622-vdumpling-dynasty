import { useCallback, useEffect, useState } from 'react';
import { formatTime } from '../shared/slots.js';
import { rupee, api } from './lib.js';

// Staff screen: open /kitchen?key=... on the outlet phone or tablet.
export default function KitchenPage() {
  const key = new URLSearchParams(window.location.search).get('key') || '';
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api(`/api/kitchen?key=${encodeURIComponent(key)}`).then((d) => { setData(d); setError(''); }).catch((e) => setError(e.message));
  }, [key]);

  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load]);

  if (error) return <p role="alert" className="p-6 text-red-800">{error}</p>;
  if (!data) return <p className="p-6 text-neutral-600">Loading orders…</p>;

  return (
    <div className="mx-auto max-w-3xl p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Campus runs · {data.date}</h1>
        <button onClick={load} className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium">Refresh</button>
      </div>
      {data.runs.map((r) => (
        <section key={r.id} className="mt-5 rounded-xl border border-neutral-200 bg-white p-4">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-bold">{formatTime(r.time)} · {r.point}</h2>
            <p className="text-sm text-neutral-600">{r.orders.length} {r.orders.length === 1 ? 'order' : 'orders'} · {rupee(r.amount)}</p>
          </div>
          {r.orders.length === 0 ? (
            <p className="mt-2 text-sm text-neutral-500">No paid orders yet.</p>
          ) : (
            <>
              <h3 className="mt-3 text-sm font-semibold uppercase tracking-wide text-neutral-500">To cook</h3>
              <ul className="mt-1 grid grid-cols-1 gap-x-6 sm:grid-cols-2">
                {r.totals.map((t) => <li key={t.name} className="flex justify-between border-b border-neutral-100 py-1 text-sm"><span>{t.name}</span><span className="font-bold tabular-nums">{t.qty}</span></li>)}
              </ul>
              <h3 className="mt-4 text-sm font-semibold uppercase tracking-wide text-neutral-500">To pack</h3>
              <ul className="mt-1 space-y-2">
                {r.orders.map((o) => (
                  <li key={o.id} className="rounded-lg bg-neutral-50 p-3 text-sm">
                    <p className="flex justify-between font-semibold"><span>{o.name} · <a className="underline" href={`tel:+91${o.phone}`}>{o.phone}</a></span><span className="font-mono">{o.id.slice(-6)}</span></p>
                    {o.hostel && <p className="text-neutral-600">{o.hostel}</p>}
                    <p className="mt-1">{o.items.map((i) => `${i.qty} × ${i.name}`).join(', ')}</p>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      ))}
    </div>
  );
}
