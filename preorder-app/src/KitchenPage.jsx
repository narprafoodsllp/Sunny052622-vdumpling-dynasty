import { useCallback, useEffect, useRef, useState } from 'react';
import { OUTLET, GST_PERCENT, EXCLUDED_CATEGORIES } from '../shared/config.js';
import { MENU_ITEMS, MENU_CATEGORIES, CATEGORY_LABELS } from '../shared/menuData.js';
import { billFor } from '../shared/bill.js';
import { formatTime } from '../shared/slots.js';
import { rupee, money, api } from './lib.js';
import { keyBytes } from './vapid.js';

const POLL_MS = 10000;
const RING_MS = 4000;

// A two-tone "tring tring" made in the browser, so no sound file is needed.
function ring(ctx) {
  const now = ctx.currentTime;
  [0, 0.45, 0.9].forEach((start) => {
    [880, 1100].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = freq;
      const t = now + start + i * 0.12;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.9, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  });
}

function Slip({ order, run, date }) {
  const bill = billFor(order.subtotal, order.discount || 0);
  return (
    <div className="print-slip">
      {/* Kitchen order ticket */}
      <section className="slip">
        <p className="slip-title">KOT · CAMPUS PRE-ORDER</p>
        <p className="slip-big">{run.name} · {formatTime(run.time)}</p>
        <p>{date} · Order {order.id.slice(-6)}</p>
        <p>{order.name} · {order.phone}</p>
        {order.hostel && <p>{order.hostel}</p>}
        <hr />
        {order.items.map((i) => <p key={i.id} className="slip-line"><span className="slip-qty">{i.qty} ×</span> {i.name}</p>)}
      </section>
      {/* Customer bill */}
      <section className="slip slip-break">
        <p className="slip-title">{OUTLET.name}</p>
        <p>{OUTLET.legalName}</p>
        <p>{OUTLET.address}</p>
        {OUTLET.gstin && <p>GSTIN {OUTLET.gstin}</p>}
        {OUTLET.fssai && <p>FSSAI Lic. No. {OUTLET.fssai}</p>}
        <hr />
        <p>Order {order.id}</p>
        <p>{date} · {run.point} · {formatTime(run.time)}</p>
        <p>{order.name} · {order.phone}</p>
        <hr />
        {order.items.map((i) => (
          <p key={i.id} className="slip-row"><span>{i.qty} × {i.name}</span><span>{money(i.price * i.qty)}</span></p>
        ))}
        <hr />
        <p className="slip-row"><span>Item total</span><span>{money(bill.subtotal)}</span></p>
        {bill.discount > 0 && <p className="slip-row"><span>Code {order.coupon_code}</span><span>-{money(bill.discount)}</span></p>}
        <p className="slip-row"><span>CGST {GST_PERCENT / 2}%</span><span>{money(bill.cgst)}</span></p>
        <p className="slip-row"><span>SGST {GST_PERCENT / 2}%</span><span>{money(bill.sgst)}</span></p>
        {bill.roundOff !== 0 && <p className="slip-row"><span>Round off</span><span>{bill.roundOff.toFixed(2)}</span></p>}
        <p className="slip-row slip-big"><span>Total</span><span>{money(order.amount)}</span></p>
        <p>Paid online</p>
        <hr />
        <p>Thank you. No mayo, only our chutneys.</p>
      </section>
    </div>
  );
}

// Staff screen: open /kitchen?key=... on the outlet tablet and keep it open.
export default function KitchenPage() {
  const key = new URLSearchParams(window.location.search).get('key') || '';
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [soundOn, setSoundOn] = useState(false);
  const [openId, setOpenId] = useState('');
  const [printing, setPrinting] = useState(null);
  const [stockOpen, setStockOpen] = useState(false);
  const [stockFind, setStockFind] = useState('');
  const audio = useRef(null);

  const load = useCallback(() => {
    api(`/api/kitchen?key=${encodeURIComponent(key)}`)
      .then((d) => { setData(d); setError(''); })
      .catch((e) => setError(e.message));
  }, [key]);

  useEffect(() => {
    load();
    const t = setInterval(load, POLL_MS);
    // Browsers pause this page in the background, so catch up the moment it is seen again.
    const seen = () => { if (!document.hidden) load(); };
    document.addEventListener('visibilitychange', seen);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', seen); };
  }, [load]);

  // Keep the screen from sleeping while this page is in front.
  useEffect(() => {
    let lock = null;
    const hold = async () => { try { if (!document.hidden && navigator.wakeLock) lock = await navigator.wakeLock.request('screen'); } catch { /* not allowed right now */ } };
    hold();
    document.addEventListener('visibilitychange', hold);
    return () => { document.removeEventListener('visibilitychange', hold); try { lock?.release(); } catch { /* already released */ } };
  }, []);

  // Order alerts that reach this device even when the browser is in the background.
  const canPush = typeof navigator !== 'undefined' && 'serviceWorker' in navigator && typeof window !== 'undefined' && 'PushManager' in window && 'Notification' in window;
  const [alerts, setAlerts] = useState('unknown'); // unknown | off | on | blocked
  useEffect(() => {
    if (!canPush) return;
    if (Notification.permission === 'denied') { setAlerts('blocked'); return; }
    // If the browser does not answer quickly, still offer the button.
    const t = setTimeout(() => setAlerts((a) => (a === 'unknown' ? 'off' : a)), 3000);
    navigator.serviceWorker.ready.then((reg) => reg.pushManager.getSubscription()).then((sub) => setAlerts(sub ? 'on' : 'off')).catch(() => setAlerts('off'));
    return () => clearTimeout(t);
  }, [canPush]);

  async function turnOnAlerts() {
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') { setAlerts('blocked'); return; }
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(data.pushKey) }));
      await api(`/api/kitchen?key=${encodeURIComponent(key)}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ push: sub.toJSON() }) });
      setAlerts('on');
    } catch (e) { setError(`Could not turn on order alerts: ${e.message}`); }
  }

  async function turnOffAlerts() {
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await api(`/api/kitchen?key=${encodeURIComponent(key)}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ pushOff: sub.endpoint }) });
        await sub.unsubscribe();
      }
      setAlerts('off');
    } catch (e) { setError(e.message); }
  }

  const waiting = data ? data.runs.flatMap((r) => r.orders).filter((o) => o.kitchen_status === 'new').length : 0;

  async function setPaused(paused) {
    try {
      await api(`/api/kitchen?key=${encodeURIComponent(key)}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ paused }) });
      load();
    } catch (e) { setError(e.message); }
  }

  // Keep ringing while any paid order has not been accepted. Browsers can
  // silently put the sound to sleep, so wake it before every ring, and if it
  // will not wake, fall back to the "switch on the bell" screen.
  useEffect(() => {
    if (!soundOn || waiting === 0 || !audio.current) return undefined;
    const play = async () => {
      const ctx = audio.current;
      try { if (ctx.state !== 'running') await ctx.resume(); } catch { /* handled below */ }
      if (ctx.state === 'running') ring(ctx); else setSoundOn(false);
    };
    play();
    const t = setInterval(play, RING_MS);
    return () => clearInterval(t);
  }, [soundOn, waiting]);

  // Show the waiting count in the tab title, and raise a desktop notification
  // when a new order arrives, in case this window is behind another one.
  const lastWaiting = useRef(0);
  useEffect(() => {
    document.title = waiting > 0 ? `(${waiting}) NEW ORDER · VDD kitchen` : 'VDD kitchen';
    if (waiting > lastWaiting.current && 'Notification' in window && Notification.permission === 'granted') {
      try { new Notification('New pre-order', { body: `${waiting} waiting to be accepted`, requireInteraction: true, tag: 'vdd-new-order' }); } catch { /* not supported here */ }
    }
    lastWaiting.current = waiting;
  }, [waiting]);

  // Tablets only allow sound after a tap, so staff switch it on once per shift.
  function startSound() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) { setError('This browser cannot play the alert sound.'); return; }
    audio.current = audio.current || new Ctx();
    audio.current.resume();
    ring(audio.current);
    setSoundOn(true);
    if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
  }

  async function setSoldOut(id, out) {
    try {
      await api(`/api/kitchen?key=${encodeURIComponent(key)}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ soldOut: { id, out } }) });
      load();
    } catch (e) { setError(e.message); }
  }

  async function move(order, status) {
    try {
      await api(`/api/kitchen?key=${encodeURIComponent(key)}`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: order.id, status }),
      });
      load();
    } catch (e) { setError(e.message); }
  }

  function print(order, run) {
    setPrinting({ order, run });
    setTimeout(() => { window.print(); setPrinting(null); }, 150);
  }

  if (!data && error) return <p role="alert" className="p-6 text-red-800">{error}</p>;
  if (!data) return <p className="p-6 text-neutral-600">Loading orders…</p>;

  return (
    <>
      <style>{`
        .print-slip { display: none; }
        @media print {
          @page { size: 80mm auto; margin: 3mm; }
          body { background: #fff; }
          .screen { display: none !important; }
          .print-slip { display: block; width: 72mm; font: 12px/1.35 'Courier New', monospace; color: #000; }
          .slip p { margin: 0; }
          .slip hr { border: 0; border-top: 1px dashed #000; margin: 4px 0; }
          .slip-title { font-weight: 700; font-size: 14px; text-align: center; }
          .slip-big { font-weight: 700; font-size: 15px; }
          .slip-line { font-size: 15px; font-weight: 700; }
          .slip-row { display: flex; justify-content: space-between; gap: 8px; }
          .slip-break { break-before: page; page-break-before: always; }
        }
      `}</style>

      {printing && <Slip order={printing.order} run={printing.run} date={data.date} />}

      <div className="screen mx-auto max-w-3xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-bold">Campus runs · {data.date}</h1>
          <div className="flex items-center gap-2">
            <button onClick={load} className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm font-medium">Refresh</button>
          </div>
        </div>

        {!soundOn ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6" role="dialog" aria-modal="true" aria-labelledby="bell-title">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center">
              <h2 id="bell-title" className="text-2xl font-extrabold text-brand">The order bell is OFF</h2>
              <p className="mt-2 text-base">{waiting > 0 ? `${waiting} new ${waiting === 1 ? 'order is' : 'orders are'} waiting right now. ` : ''}You will not hear new orders until you switch it on. Do this every time this page is opened or refreshed.</p>
              <button autoFocus onClick={startSound} className="mt-5 w-full rounded-xl bg-amber-400 px-4 py-5 text-xl font-extrabold text-ink">Switch on the bell</button>
              <p className="mt-3 text-sm text-neutral-600">You should hear a test ring. If you do not, turn up the volume.</p>
            </div>
          </div>
        ) : (
          <p className="mt-4 rounded-xl bg-green-50 px-4 py-2 text-sm text-green-900">Bell is on. It rings only while this page is in front, with the volume up.</p>
        )}
        {data.pushKey && canPush && alerts !== 'unknown' && (
          <div className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-2 text-sm ${alerts === 'on' ? 'bg-green-50 text-green-900' : 'bg-amber-100 text-amber-950'}`}>
            <span className="font-semibold">
              {alerts === 'on' && 'Order alerts are ON for this device, even when this page is in the background.'}
              {alerts === 'off' && 'Order alerts are OFF for this device. If you open another app, you will miss new orders.'}
              {alerts === 'blocked' && 'Notifications are blocked for this site. Allow them in the browser settings, then reload.'}
            </span>
            {alerts === 'off' && <button onClick={turnOnAlerts} className="rounded-lg bg-brand px-3 py-1.5 font-semibold text-white">Turn on order alerts</button>}
            {alerts === 'on' && <button onClick={turnOffAlerts} className="rounded-lg border border-neutral-400 bg-white px-3 py-1.5 font-semibold">Turn off</button>}
          </div>
        )}
        {data.pushKey && !canPush && (
          <p className="mt-3 rounded-xl bg-amber-100 px-4 py-2 text-sm text-amber-950">This browser cannot show order alerts in the background. On an iPhone or iPad, add this page to the Home Screen first.</p>
        )}
        <div className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-2 text-sm ${data.paused ? 'bg-amber-100 text-amber-950' : 'bg-neutral-100'}`}>
          <span className="font-semibold">{data.paused ? 'New orders are STOPPED. Customers cannot order.' : 'Taking new orders.'}</span>
          <button onClick={() => setPaused(!data.paused)} className="rounded-lg border border-neutral-400 bg-white px-3 py-1.5 font-semibold">
            {data.paused ? 'Start taking orders again' : 'Stop taking orders'}
          </button>
        </div>
        <div className="mt-2 rounded-xl bg-neutral-100 px-4 py-2 text-sm">
          <button onClick={() => setStockOpen(!stockOpen)} aria-expanded={stockOpen} className="flex w-full items-center justify-between font-semibold">
            <span>Sold-out items: {data.soldOut.length === 0 ? 'none' : data.soldOut.length}</span>
            <span className="rounded-lg border border-neutral-400 bg-white px-3 py-1.5">{stockOpen ? 'Close' : 'Mark an item sold out'}</span>
          </button>
          {stockOpen && (
            <div className="mt-3">
              <label className="block font-medium">Find an item
                <input value={stockFind} onChange={(e) => setStockFind(e.target.value)} className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base" />
              </label>
              <div className="mt-2 max-h-80 overflow-y-auto rounded-lg bg-white">
                {MENU_CATEGORIES.filter((c) => !EXCLUDED_CATEGORIES.includes(c)).map((c) => {
                  const rows = MENU_ITEMS.filter((m) => m.category === c && m.name.toLowerCase().includes(stockFind.trim().toLowerCase()));
                  if (rows.length === 0) return null;
                  return (
                    <div key={c}>
                      <p className="bg-neutral-200 px-3 py-1 text-xs font-bold uppercase tracking-wide">{CATEGORY_LABELS[c] || c}</p>
                      {rows.map((m) => {
                        const out = data.soldOut.includes(m.id);
                        return (
                          <label key={m.id} className={`flex items-center justify-between gap-3 border-b border-neutral-100 px-3 py-2 ${out ? 'bg-red-50' : ''}`}>
                            <span>{m.name}</span>
                            <span className="flex items-center gap-2 font-semibold">
                              {out ? 'Sold out' : 'Available'}
                              <input type="checkbox" checked={out} onChange={(e) => setSoldOut(m.id, e.target.checked)} className="h-5 w-5 accent-[#DC143C]" aria-label={`${m.name} sold out`} />
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
              <p className="mt-2 text-neutral-600">Tick an item to hide it from customers. Untick it when it is back. Sold-out items stay switched off until you untick them.</p>
            </div>
          )}
        </div>
        <p className="mt-2 text-sm text-neutral-600">Rider's phone: open <span className="font-mono">/rider?key=…</span> with the same key to mark orders delivered.</p>
        {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
        {waiting > 0 && (
          <p role="status" className="mt-3 rounded-xl bg-brand px-4 py-3 text-lg font-bold text-white">
            {waiting} new {waiting === 1 ? 'order' : 'orders'} waiting. Open and accept to stop the bell.
          </p>
        )}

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
                <h3 className="mt-3 text-sm font-semibold uppercase tracking-wide text-neutral-500">To cook for this run</h3>
                <ul className="mt-1 grid grid-cols-1 gap-x-6 sm:grid-cols-2">
                  {r.totals.map((t) => <li key={t.name} className="flex justify-between border-b border-neutral-100 py-1 text-sm"><span>{t.name}</span><span className="font-bold tabular-nums">{t.qty}</span></li>)}
                </ul>
                <h3 className="mt-4 text-sm font-semibold uppercase tracking-wide text-neutral-500">Orders</h3>
                <ul className="mt-1 space-y-2">
                  {r.orders.map((o) => {
                    const isOpen = openId === o.id;
                    const badge = { new: 'bg-brand text-white', accepted: 'bg-amber-100 text-amber-900', ready: 'bg-green-100 text-green-900', delivered: 'bg-neutral-200 text-neutral-700', left_with_guard: 'bg-purple-100 text-purple-900' }[o.kitchen_status];
                    const label = { new: 'NEW', accepted: 'Cooking', ready: 'Ready', delivered: 'Delivered', left_with_guard: 'Left at gate' }[o.kitchen_status];
                    return (
                      <li key={o.id} className={`rounded-lg border p-3 text-sm ${o.kitchen_status === 'new' ? 'border-brand bg-red-50' : 'border-neutral-200 bg-neutral-50'}`}>
                        <button onClick={() => setOpenId(isOpen ? '' : o.id)} aria-expanded={isOpen} className="flex w-full items-center justify-between gap-3 text-left">
                          <span className="font-semibold">{o.name} <span className="font-mono font-normal text-neutral-500">{o.id.slice(-6)}</span></span>
                          <span className="flex items-center gap-2">
                            <span className="tabular-nums">{rupee(o.amount)}</span>
                            <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${badge}`}>{label}</span>
                          </span>
                        </button>
                        {isOpen && (
                          <div className="mt-3 border-t border-neutral-200 pt-3">
                            <p><a className="underline" href={`tel:+91${o.phone}`}>{o.phone}</a>{o.hostel && ` · ${o.hostel}`}</p>
                            <ul className="mt-2 space-y-0.5 text-base">
                              {o.items.map((i) => <li key={i.id}><span className="font-bold tabular-nums">{i.qty} ×</span> {i.name}</li>)}
                            </ul>
                            <div className="mt-3 flex flex-wrap gap-2">
                              {o.kitchen_status === 'new' && <button onClick={() => move(o, 'accepted')} className="rounded-lg bg-brand px-4 py-2.5 font-semibold text-white">Accept order</button>}
                              {o.kitchen_status === 'accepted' && <button onClick={() => { move(o, 'ready'); print(o, r); }} className="rounded-lg bg-green-700 px-4 py-2.5 font-semibold text-white">Mark ready and print</button>}
                              <button onClick={() => print(o, r)} className="rounded-lg border border-neutral-300 bg-white px-4 py-2.5 font-semibold">Print KOT and bill</button>
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
