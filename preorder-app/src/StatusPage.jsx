import { useEffect, useState } from 'react';
import { OUTLET, GST_PERCENT } from '../shared/config.js';
import { formatTime } from '../shared/slots.js';
import { rupee, money, api } from './lib.js';
import { TermsList } from './Terms.jsx';

const STEPS = [
  { key: 'new', label: 'Order received' },
  { key: 'accepted', label: 'Accepted by the kitchen' },
  { key: 'ready', label: 'Ready, leaving for your gate' },
  { key: 'delivered', label: 'Delivered' },
];
const DONE = ['delivered', 'left_with_guard'];
const stepIndex = (s) => (s === 'left_with_guard' ? 3 : Math.max(0, STEPS.findIndex((x) => x.key === s)));

const PROGRESS = {
  new: 'Order received. The kitchen will start on it for your run.',
  accepted: 'The kitchen is preparing your order.',
  ready: 'Packed and ready. It leaves with our rider for your gate.',
  delivered: 'Delivered. Enjoy your meal.',
  left_with_guard: 'You were not at the gate, so our rider left your order at the gate.',
};

export default function StatusPage() {
  const id = new URLSearchParams(window.location.search).get('order_id') || '';
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [tries, setTries] = useState(0);

  // A payment can take a few seconds to confirm, so check a handful of times.
  useEffect(() => {
    let stop = false;
    api(`/api/order?id=${encodeURIComponent(id)}`)
      .then((o) => {
        if (stop) return;
        setOrder(o);
        if (o.status === 'pending' && tries < 10) setTimeout(() => !stop && setTries((t) => t + 1), 3000);
      })
      .catch((e) => !stop && setError(e.message));
    return () => { stop = true; };
  }, [id, tries]);

  // Once paid, keep the page up to date until the order is handed over.
  const live = order?.status === 'paid' && !DONE.includes(order.kitchenStatus);
  useEffect(() => {
    if (!live) return undefined;
    const check = () => { if (!document.hidden) api(`/api/order?id=${encodeURIComponent(id)}`).then(setOrder).catch(() => {}); };
    const t = setInterval(check, 20000);
    document.addEventListener('visibilitychange', check);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', check); };
  }, [live, id]);

  // Remember today's order so the menu page can link back here.
  useEffect(() => {
    if (order?.status === 'paid') { try { localStorage.setItem('vdd-last-order', JSON.stringify({ id: order.id, date: order.serviceDate })); } catch { /* ignore */ } }
  }, [order?.status, order?.id, order?.serviceDate]);

  const date = order && new Date(`${order.serviceDate}T12:00:00+05:30`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' });
  const help = `https://wa.me/${OUTLET.whatsapp}?text=${encodeURIComponent(`Hi, I need help with pre-order ${id}`)}`;

  return (
    <div className="mx-auto min-h-screen max-w-lg bg-white px-4 py-8 shadow-sm">
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-red-800">{error}</p>}
      {!order && !error && <p className="text-neutral-600">Checking your payment…</p>}

      {order?.status === 'paid' && (
        <>
          <p className="text-sm font-semibold uppercase tracking-wide text-green-700">Payment received</p>
          <h1 className="mt-1 text-2xl font-bold">Your order is confirmed, {order.name.split(' ')[0]}.</h1>
          <div className="mt-5 rounded-xl border border-neutral-200 p-4">
            <p className="text-sm text-neutral-500">Collect at</p>
            <p className="text-lg font-semibold">{order.drop.point}</p>
            <p className="text-lg">{date}, {formatTime(order.drop.time)}</p>
            <ol className="mt-4 space-y-2" aria-label="Order progress">
              {STEPS.map((st, i) => {
                const at = stepIndex(order.kitchenStatus);
                const state = i < at || (i === at && DONE.includes(order.kitchenStatus)) ? 'done' : i === at ? 'now' : 'todo';
                const label = i === 3 && order.kitchenStatus === 'left_with_guard' ? 'Left at the gate' : st.label;
                return (
                  <li key={st.key} aria-current={state === 'now' ? 'step' : undefined} className={`flex items-center gap-3 text-sm ${state === 'todo' ? 'text-neutral-400' : 'font-semibold text-ink'}`}>
                    <span aria-hidden="true" className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${state === 'done' ? 'bg-green-700 text-white' : state === 'now' ? 'bg-brand text-white' : 'border border-neutral-300 text-neutral-400'}`}>{state === 'done' ? '✓' : i + 1}</span>
                    {label}{state === 'done' && <span className="sr-only"> (done)</span>}
                  </li>
                );
              })}
            </ol>
            <p role="status" className="mt-3 rounded-lg bg-neutral-100 px-3 py-2 text-sm font-semibold">{PROGRESS[order.kitchenStatus] || PROGRESS.new}</p>
            {live && <p className="mt-2 text-xs text-neutral-500">This page updates by itself. Keep it open to follow your order.</p>}
            {!['delivered', 'left_with_guard'].includes(order.kitchenStatus) && (
              <p className="mt-3 text-sm text-neutral-600">Our rider will call you when he reaches the gate. Show this order number: <span className="font-mono font-semibold text-ink">{order.id.slice(-6)}</span></p>
            )}
          </div>
          <ul className="mt-5 divide-y divide-neutral-100">
            {order.items.map((i) => (
              <li key={i.id} className="flex justify-between py-2 text-sm"><span>{i.qty} × {i.name}</span><span className="tabular-nums">{rupee(i.price * i.qty)}</span></li>
            ))}
          </ul>
          <div className="mt-2 flex justify-between border-t border-neutral-200 pt-3 text-sm"><span>Item total</span><span className="tabular-nums">{rupee(order.subtotal)}</span></div>
          {order.discount > 0 && <div className="mt-1 flex justify-between text-sm font-semibold text-green-800"><span>Code {order.couponCode}</span><span className="tabular-nums">−{rupee(order.discount)}</span></div>}
          <div className="mt-1 flex justify-between text-sm"><span>GST {GST_PERCENT}% and round off</span><span className="tabular-nums">{money(order.amount - order.subtotal + (order.discount || 0))}</span></div>
          <div className="mt-1 flex justify-between font-bold"><span>Paid</span><span className="tabular-nums">{rupee(order.amount)}</span></div>
          <div className="mt-5 rounded-xl border-2 border-brand bg-red-50 p-3"><TermsList className="text-sm" /></div>
        </>
      )}

      {order?.status === 'pending' && (
        <>
          <h1 className="text-xl font-bold">We are confirming your payment…</h1>
          <p className="mt-2 text-neutral-600">This usually takes a few seconds. If you did not finish paying, your order has not been placed and nothing has been charged.</p>
        </>
      )}

      {order?.status === 'failed' && (
        <>
          <h1 className="text-xl font-bold">The payment did not go through.</h1>
          <p className="mt-2 text-neutral-600">Your order has not been placed. If money left your account, it is returned automatically by your bank.</p>
        </>
      )}

      <div className="mt-8 flex flex-col gap-3">
        <a href="/" className="rounded-xl bg-brand px-4 py-3 text-center font-semibold text-white">{order?.status === 'paid' ? 'Order something else' : 'Back to the menu'}</a>
        <a href={help} className="rounded-xl border border-neutral-300 px-4 py-3 text-center font-semibold">Get help on WhatsApp</a>
      </div>
    </div>
  );
}
