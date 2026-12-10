import { useEffect, useState } from 'react';
import { OUTLET, DROPS, GST_PERCENT } from '../shared/config.js';
import { rupee, money, api } from './lib.js';

const niceDate = (ymd, opts = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) => new Date(`${ymd}T12:00:00+05:30`).toLocaleDateString('en-IN', { ...opts, timeZone: 'Asia/Kolkata' });
const STATUS = { new: 'Not accepted', accepted: 'Accepted', ready: 'Ready', delivered: 'Delivered', left_with_guard: 'Left at gate' };

function Tile({ label, value, note }) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-3">
      <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
      {note && <p className="text-xs text-neutral-500">{note}</p>}
    </div>
  );
}

export function csvFor(report) {
  // A cell that begins like a formula is prefixed so a spreadsheet shows it as text and never runs it.
  const cell = (v) => { const s = String(v ?? ''); return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
  const rows = [['Order', 'Campus', 'Customer', 'Mobile', 'Items', 'Item total', 'Discount', 'Coupon', 'Amount paid', 'Status']];
  for (const o of report.orders) {
    rows.push([o.id, DROPS.find((d) => d.id === o.drop_id)?.name || o.drop_id, o.name, o.phone, o.items.map((i) => `${i.qty} x ${i.name}`).join('; '), o.subtotal, o.discount, o.coupon_code, o.amount, STATUS[o.kitchen_status] || o.kitchen_status]);
  }
  return rows.map((r) => r.map(cell).join(',')).join('\r\n');
}

function download(name, text) {
  const url = URL.createObjectURL(new Blob(['﻿', text], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}

function DayReport() {
  const [date, setDate] = useState('');
  const [r, setR] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api(`/api/reports${date ? `?date=${date}` : ''}`).then((d) => { setR(d); setError(''); }).catch((e) => setError(e.message)); }, [date]);
  if (!r) return <p className={error ? 'text-red-800' : 'text-neutral-600'} role={error ? 'alert' : undefined}>{error || 'Loading…'}</p>;
  const t = r.totals;
  return (
    <section aria-labelledby="day-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="day-title" className="text-lg font-bold">Day-end report</h2>
          <p className="text-sm text-neutral-600">{OUTLET.name} · {niceDate(r.date)} · paid pre-orders only</p>
        </div>
        <div className="screen flex flex-wrap items-end gap-2">
          <label className="text-sm font-medium">Date<input type="date" max={r.today} value={r.date} onChange={(e) => e.target.value && setDate(e.target.value)} className="mt-1 block rounded-lg border border-neutral-300 px-3 py-2" /></label>
          <button onClick={() => download(`vdd-preorders-${r.date}.csv`, csvFor(r))} disabled={!r.orders.length} className="rounded-lg border border-neutral-400 bg-white px-3 py-2 text-sm font-semibold disabled:text-neutral-400">Download CSV</button>
          <button onClick={() => window.print()} className="rounded-lg border border-neutral-400 bg-white px-3 py-2 text-sm font-semibold">Print</button>
        </div>
      </div>
      {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tile label="Orders" value={t.orders} note={`${t.units} items`} />
        <Tile label="Collected" value={rupee(t.collected)} note="Paid online, with GST" />
        <Tile label="Handed over" value={t.delivered} note={`${t.leftAtGate} left at gate`} />
        <Tile label="Not handed over" value={t.notHandedOver} note="Still open in the app" />
      </div>

      {t.orders === 0 ? <p className="mt-4 rounded-xl bg-neutral-100 px-4 py-3 text-sm">No paid orders on this day.</p> : (
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div>
            <h3 className="font-semibold">Items sold</h3>
            <table className="mt-2 w-full text-sm">
              <thead><tr className="border-b border-neutral-300 text-left"><th className="py-1 font-medium">Item</th><th className="py-1 text-right font-medium">Qty</th><th className="py-1 text-right font-medium">Amount</th></tr></thead>
              <tbody>{r.items.map((i) => <tr key={i.name} className="border-b border-neutral-100"><td className="py-1">{i.name}</td><td className="py-1 text-right tabular-nums">{i.qty}</td><td className="py-1 text-right tabular-nums">{rupee(i.amount)}</td></tr>)}</tbody>
            </table>
          </div>
          <div>
            <h3 className="font-semibold">Amount</h3>
            <table className="mt-2 w-full text-sm">
              <tbody>
                <tr className="border-b border-neutral-100"><td className="py-1">Item total</td><td className="py-1 text-right tabular-nums">{money(t.itemTotal)}</td></tr>
                <tr className="border-b border-neutral-100"><td className="py-1">Coupon discounts</td><td className="py-1 text-right tabular-nums">−{money(t.discount)}</td></tr>
                <tr className="border-b border-neutral-100"><td className="py-1">Taxable value</td><td className="py-1 text-right tabular-nums">{money(t.taxable)}</td></tr>
                <tr className="border-b border-neutral-100"><td className="py-1">CGST {GST_PERCENT / 2}%</td><td className="py-1 text-right tabular-nums">{money(t.cgst)}</td></tr>
                <tr className="border-b border-neutral-100"><td className="py-1">SGST {GST_PERCENT / 2}%</td><td className="py-1 text-right tabular-nums">{money(t.sgst)}</td></tr>
                <tr className="border-b border-neutral-100"><td className="py-1">Round off</td><td className="py-1 text-right tabular-nums">{t.roundOff.toFixed(2)}</td></tr>
                <tr className="font-bold"><td className="py-1">Collected</td><td className="py-1 text-right tabular-nums">{money(t.collected)}</td></tr>
              </tbody>
            </table>
            <h3 className="mt-4 font-semibold">By campus</h3>
            <table className="mt-2 w-full text-sm">
              <tbody>{r.campuses.map((c) => <tr key={c.id} className="border-b border-neutral-100"><td className="py-1">{c.name}</td><td className="py-1 text-right tabular-nums">{c.orders} orders</td><td className="py-1 text-right tabular-nums">{rupee(c.amount)}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

// One series, so one colour and no legend. Hover or focus a bar for its day.
function DailyBars({ days }) {
  const [hot, setHot] = useState(null);
  const W = 720, H = 200, left = 44, bottom = 22, top = 8;
  const max = Math.max(1, ...days.map((d) => d.amount));
  const step = 10 ** Math.floor(Math.log10(max));
  const ceil = Math.ceil(max / step) * step;
  const slot = (W - left) / days.length;
  const y = (v) => top + (H - top - bottom) * (1 - v / ceil);
  const ticks = [0, ceil / 2, ceil];
  const months = days.map((d, i) => ({ d, i })).filter(({ d }) => d.date.endsWith('-01'));
  const h = hot !== null ? days[hot] : null;
  return (
    <figure className="mt-3">
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Amount collected per day, last ${days.length} days. The weekly table below has the same figures.`}>
          {ticks.map((v) => (
            <g key={v}>
              <line x1={left} x2={W} y1={y(v)} y2={y(v)} stroke="#e5e5e5" strokeWidth="1" />
              <text x={left - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#525252">{v >= 1000 ? `₹${v / 1000}k` : `₹${v}`}</text>
            </g>
          ))}
          {months.map(({ d, i }) => <text key={d.date} x={left + i * slot} y={H - 6} fontSize="11" fill="#525252">{niceDate(d.date, { month: 'short' })}</text>)}
          {days.map((d, i) => {
            const bh = d.amount > 0 ? Math.max(2, y(0) - y(d.amount)) : 0;
            const bw = Math.max(1.5, slot - 2);
            return (
              <g key={d.date} tabIndex={0} onMouseEnter={() => setHot(i)} onMouseLeave={() => setHot(null)} onFocus={() => setHot(i)} onBlur={() => setHot(null)} aria-label={`${niceDate(d.date)}: ${d.orders} orders, ${rupee(d.amount)}`} style={{ outline: 'none' }}>
                <rect x={left + i * slot} y={top} width={slot} height={H - top - bottom} fill="transparent" />
                {bh > 0 && <path d={`M${left + i * slot + 1},${y(0)} v${-(bh - Math.min(2, bh))} q0,${-Math.min(2, bh)} ${Math.min(2, bw / 2)},${-Math.min(2, bh)} h${bw - 2 * Math.min(2, bw / 2)} q${Math.min(2, bw / 2)},0 ${Math.min(2, bw / 2)},${Math.min(2, bh)} v${bh - Math.min(2, bh)} z`} fill={hot === i ? '#7f0d24' : '#b01030'} />}
              </g>
            );
          })}
          <line x1={left} x2={W} y1={y(0)} y2={y(0)} stroke="#a3a3a3" strokeWidth="1" />
        </svg>
        {h && (
          <div role="status" className="pointer-events-none absolute top-0 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs shadow" style={{ left: `${Math.min(78, Math.max(8, ((left + hot * slot) / W) * 100))}%` }}>
            <span className="font-semibold">{niceDate(h.date, { weekday: 'short', day: 'numeric', month: 'short' })}</span> · {h.orders} orders · {rupee(h.amount)}
          </div>
        )}
      </div>
      <figcaption className="text-xs text-neutral-500">Amount collected per day, paid pre-orders, last {days.length} days.</figcaption>
    </figure>
  );
}

function Trends() {
  const [t, setT] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/api/reports?trends=1').then(setT).catch((e) => setError(e.message)); }, []);
  if (!t) return <p className={error ? 'text-red-800' : 'text-neutral-600'} role={error ? 'alert' : undefined}>{error || 'Loading…'}</p>;
  return (
    <section aria-labelledby="trend-title" className="screen mt-10">
      <h2 id="trend-title" className="text-lg font-bold">Last 3 months</h2>
      <p className="text-sm text-neutral-600">{niceDate(t.from)} to {niceDate(t.to)}</p>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tile label="Orders" value={t.totals.orders} note={`on ${t.totals.daysWithOrders} days`} />
        <Tile label="Collected" value={rupee(t.totals.amount)} />
        <Tile label="Average order" value={rupee(t.totals.average)} />
        <Tile label="Customers" value={t.totals.customers} note={`${t.totals.repeatCustomers} ordered more than once`} />
      </div>
      <DailyBars days={t.days} />
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <div>
          <h3 className="font-semibold">Week by week</h3>
          <table className="mt-2 w-full text-sm">
            <thead><tr className="border-b border-neutral-300 text-left"><th className="py-1 font-medium">Week starting</th><th className="py-1 text-right font-medium">Orders</th><th className="py-1 text-right font-medium">Collected</th></tr></thead>
            <tbody>{[...t.weeks].reverse().map((w) => <tr key={w.start} className="border-b border-neutral-100"><td className="py-1">{niceDate(w.start, { day: 'numeric', month: 'short' })}</td><td className="py-1 text-right tabular-nums">{w.orders}</td><td className="py-1 text-right tabular-nums">{rupee(w.amount)}</td></tr>)}</tbody>
          </table>
        </div>
        <div>
          <h3 className="font-semibold">Top items</h3>
          {t.topItems.length === 0 ? <p className="mt-2 text-sm text-neutral-600">No orders yet.</p> : (
            <table className="mt-2 w-full text-sm">
              <thead><tr className="border-b border-neutral-300 text-left"><th className="py-1 font-medium">Item</th><th className="py-1 text-right font-medium">Qty</th><th className="py-1 text-right font-medium">Amount</th></tr></thead>
              <tbody>{t.topItems.map((i) => <tr key={i.name} className="border-b border-neutral-100"><td className="py-1">{i.name}</td><td className="py-1 text-right tabular-nums">{i.qty}</td><td className="py-1 text-right tabular-nums">{rupee(i.amount)}</td></tr>)}</tbody>
            </table>
          )}
          <h3 className="mt-4 font-semibold">By campus</h3>
          <table className="mt-2 w-full text-sm">
            <tbody>{t.campuses.map((c) => <tr key={c.id} className="border-b border-neutral-100"><td className="py-1">{c.name}</td><td className="py-1 text-right tabular-nums">{c.orders} orders</td><td className="py-1 text-right tabular-nums">{rupee(c.amount)}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export default function ReportsPage() {
  return (
    <div className="mx-auto max-w-4xl p-4">
      <style>{'@media print { .screen { display: none !important; } body { background: #fff; } }'}</style>
      <DayReport />
      <Trends />
    </div>
  );
}
