import { useCallback, useEffect, useState } from 'react';
import { formatTime } from '../shared/slots.js';
import { rupee, api } from './lib.js';

// Rider's phone: open /rider?key=... to see today's packed orders per gate
// and record what happened to each one. The times shown are when he must be at the gate.
export default function RiderPage() {
  const key = new URLSearchParams(window.location.search).get('key') || '';
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(() => {
    api(`/api/kitchen?key=${encodeURIComponent(key)}`).then((d) => { setData(d); setError(''); }).catch((e) => setError(e.message));
  }, [key]);

  useEffect(() => {
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [load]);

  async function mark(order, status) {
    setBusyId(order.id);
    try {
      await api(`/api/kitchen?key=${encodeURIComponent(key)}`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: order.id, status }),
      });
      load();
    } catch (e) { setError(e.message); }
    setBusyId('');
  }

  if (!data && error) return <p role="alert" className="p-6 text-red-800">{error}</p>;
  if (!data) return <p className="p-6 text-neutral-600">Loading orders…</p>;

  return (
    <div className="mx-auto max-w-lg p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Deliveries · {data.date}</h1>
        <button onClick={load} className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm font-medium">Refresh</button>
      </div>
      {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}

      {data.runs.map((r) => {
        const left = r.orders.filter((o) => o.kitchen_status !== 'delivered' && o.kitchen_status !== 'left_with_guard').length;
        return (
          <section key={r.id} className="mt-5">
            <h2 className="text-lg font-bold">{formatTime(r.time)} · {r.point}</h2>
            <p className="text-sm text-neutral-600">{r.orders.length === 0 ? 'No orders for this gate.' : `${left} of ${r.orders.length} still to hand over`}</p>
            <ul className="mt-2 space-y-3">
              {r.orders.map((o) => {
                const done = o.kitchen_status === 'delivered' || o.kitchen_status === 'left_with_guard';
                const packed = o.kitchen_status === 'ready';
                return (
                  <li key={o.id} className={`rounded-xl border p-3 ${done ? 'border-neutral-200 bg-neutral-100 text-neutral-500' : 'border-neutral-300 bg-white'}`}>
                    <p className="flex items-baseline justify-between gap-2">
                      <span className="text-base font-bold">{o.name}</span>
                      <span className="font-mono text-sm">{o.id.slice(-6)}</span>
                    </p>
                    {o.hostel && <p className="text-sm">{o.hostel}</p>}
                    <p className="mt-1 text-sm">{o.items.map((i) => `${i.qty} × ${i.name}`).join(', ')}</p>
                    <p className="mt-1 text-sm">{rupee(o.amount)} · paid online, collect nothing</p>
                    {done ? (
                      <p className="mt-2 text-sm font-semibold">{o.kitchen_status === 'delivered' ? 'Handed to customer' : 'Left at the gate'}</p>
                    ) : (
                      <>
                        {!packed && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-1.5 text-sm text-amber-900">Kitchen has not marked this packed yet.</p>}
                        <a href={`tel:+91${o.phone}`} className="mt-3 block rounded-lg border border-neutral-300 px-4 py-3 text-center text-base font-semibold">Call {o.phone}</a>
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          <button disabled={busyId === o.id} onClick={() => mark(o, 'delivered')} className="rounded-lg bg-green-700 px-3 py-3 text-base font-bold text-white disabled:opacity-50">Handed over</button>
                          <button disabled={busyId === o.id} onClick={() => mark(o, 'left_with_guard')} className="rounded-lg bg-neutral-800 px-3 py-3 text-base font-bold text-white disabled:opacity-50">Left at gate</button>
                        </div>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
