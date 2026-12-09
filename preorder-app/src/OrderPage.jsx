import { useEffect, useMemo, useState } from 'react';
import { MENU_ITEMS, MENU_CATEGORIES, CATEGORY_LABELS } from '../shared/menuData.js';
import { OUTLET, MIN_ORDER, MAX_QTY, EXCLUDED_CATEGORIES, CUTOFF_MINUTES, GST_PERCENT, ORDER_OPENS } from '../shared/config.js';
import { billFor } from '../shared/bill.js';
import { todayRuns, closedMessage, formatTime, todayIST } from '../shared/slots.js';
import { rupee, money, api, saved } from './lib.js';
import { TermsList, TermsPopup } from './Terms.jsx';

const CATEGORIES = MENU_CATEGORIES.filter((c) => !EXCLUDED_CATEGORIES.includes(c) && MENU_ITEMS.some((m) => m.category === c));

function VegMark({ isVeg }) {
  const veg = isVeg === true;
  const label = veg ? 'Vegetarian' : isVeg === 'egg' ? 'Contains egg' : 'Non-vegetarian';
  const colour = veg ? 'border-green-700 text-green-700' : isVeg === 'egg' ? 'border-amber-600 text-amber-600' : 'border-red-700 text-red-700';
  return (
    <span role="img" aria-label={label} title={label} className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border-2 ${colour}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
    </span>
  );
}

function Stepper({ qty, onChange, name }) {
  if (!qty) {
    return (
      <button onClick={() => onChange(1)} aria-label={`Add ${name}`} className="h-9 w-20 rounded-lg border border-brand bg-white text-sm font-semibold text-brand active:bg-red-50">
        ADD
      </button>
    );
  }
  return (
    <div className="flex h-9 w-20 items-center justify-between rounded-lg bg-brand text-white">
      <button onClick={() => onChange(qty - 1)} aria-label={`Remove one ${name}`} className="h-9 w-7 text-lg font-bold">−</button>
      <span aria-live="polite" className="text-sm font-semibold tabular-nums">{qty}</span>
      <button onClick={() => onChange(Math.min(MAX_QTY, qty + 1))} aria-label={`Add one more ${name}`} className="h-9 w-7 text-lg font-bold">+</button>
    </div>
  );
}

export default function OrderPage() {
  const [runs, setRuns] = useState(() => todayRuns());
  const [dropId, setDropId] = useState(() => saved.get().dropId || '');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [vegOnly, setVegOnly] = useState(false);
  const [cart, setCart] = useState({});
  const [checkout, setCheckout] = useState(false);
  const [form, setForm] = useState(() => ({ name: saved.get().name || '', phone: saved.get().phone || '', hostel: saved.get().hostel || '' }));
  const [busy, setBusy] = useState(false);
  const [agreed, setAgreed] = useState(false);
  // A link back to today's order, if this phone placed one.
  const [lastOrder] = useState(() => {
    try { const o = JSON.parse(localStorage.getItem('vdd-last-order') || 'null'); return o && o.date === todayIST() ? o.id : ''; } catch { return ''; }
  });
  const [showTerms, setShowTerms] = useState(true);
  const [shop, setShop] = useState({ paused: false, full: [], soldOut: [] });
  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState(null); // { code, discount }
  const [couponMsg, setCouponMsg] = useState('');

  // Staff can pause ordering and runs can fill up, so ask the server on arrival.
  useEffect(() => { api('/api/shop').then(setShop).catch(() => {}); }, []);
  const [error, setError] = useState('');

  // Cut-offs pass while the page is open, so refresh the run dates each minute.
  useEffect(() => {
    const t = setInterval(() => setRuns(todayRuns()), 30000);
    return () => clearInterval(t);
  }, []);

  const run = runs.find((r) => r.id === dropId && r.open && !shop.full.includes(r.id));
  const picked = runs.find((r) => r.id === dropId);
  const noneOpen = runs.every((r) => !r.open);

  // If the cut-off passes while the review sheet is open, close it.
  useEffect(() => { if (checkout && !run) setCheckout(false); }, [checkout, run]);
  const lines = useMemo(
    () => Object.entries(cart).map(([id, qty]) => ({ ...MENU_ITEMS.find((m) => m.id === Number(id)), qty })),
    [cart]
  );
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const bill = billFor(subtotal, coupon?.discount || 0);
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const shortBy = Math.max(0, MIN_ORDER - subtotal);
  const visible = MENU_ITEMS.filter((m) => m.category === category && (!vegOnly || m.isVeg === true));

  const setQty = (id, qty) => {
    // The discount depends on what is in the cart, so a change means applying the code again.
    if (coupon) { setCoupon(null); setCouponMsg('Your order changed. Apply the code again.'); }
    setCart((c) => {
      const next = { ...c };
      if (qty > 0) next[id] = qty; else delete next[id];
      return next;
    });
  };

  // If staff mark something sold out while it is in the cart, take it out.
  useEffect(() => {
    const gone = Object.keys(cart).filter((id) => shop.soldOut.includes(Number(id)));
    if (gone.length === 0) return;
    setCoupon(null);
    setCart((c) => Object.fromEntries(Object.entries(c).filter(([id]) => !shop.soldOut.includes(Number(id)))));
    setError('An item in your order has just sold out, so we removed it.');
  }, [shop.soldOut, cart]);

  async function applyCoupon() {
    setCouponMsg('');
    try {
      const c = await api('/api/coupon', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ code: couponInput, phone: form.phone, items: lines.map((l) => ({ id: l.id, qty: l.qty })) }),
      });
      setCoupon(c);
      setCouponMsg(`Code ${c.code} applied: ${rupee(c.discount)} off.`);
    } catch (err) {
      setCoupon(null);
      setCouponMsg(err.message);
    }
  }

  async function pay(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      saved.set({ ...form, dropId });
      const data = await api('/api/orders', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...form, dropId, agreed, coupon: coupon?.code || '', items: lines.map((l) => ({ id: l.id, qty: l.qty })) }),
      });
      if (data.demo) { window.location.href = `/status?order_id=${data.orderId}`; return; }
      if (typeof window.Cashfree !== 'function') throw new Error('The payment page could not load. Check your connection and try again.');
      await window.Cashfree({ mode: data.mode }).checkout({ paymentSessionId: data.paymentSessionId, redirectTarget: '_self' });
    } catch (err) {
      setError(err.message);
      setRuns(todayRuns());
      api('/api/shop').then(setShop).catch(() => {});
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto min-h-screen max-w-lg bg-white pb-28 shadow-sm">
      <header className="bg-brand px-4 pb-5 pt-6 text-white">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="" className="h-11 w-11 rounded-full bg-white" />
          <div>
            <h1 className="text-lg font-bold leading-tight">VDumpling Dynasty</h1>
            <p className="text-sm text-white/90">Jatni · Campus pre-order</p>
          </div>
        </div>
        <p className="mt-4 text-sm text-white/95">
          Order between {formatTime(ORDER_OPENS)} and the cut-off, pay online, and collect hot Mo:Mo at your campus gate the same evening. Free delivery on orders of {rupee(MIN_ORDER)} or more. Prices exclude {GST_PERCENT}% GST.
        </p>
      </header>

      {showTerms && <TermsPopup onClose={() => setShowTerms(false)} />}

      {shop.paused && (
        <p role="status" className="bg-amber-100 px-4 py-3 text-center font-semibold text-amber-950">
          We are not taking pre-orders right now. Please check again later.
        </p>
      )}

      {lastOrder && (
        <a href={`/status?order_id=${encodeURIComponent(lastOrder)}`} className="mx-4 mt-4 block rounded-xl border-2 border-green-700 bg-green-50 px-4 py-3 font-semibold text-green-900">You have an order today. Tap to track it →</a>
      )}
      <section aria-labelledby="where" className="px-4 pt-5">
        <h2 id="where" className="text-sm font-semibold uppercase tracking-wide text-neutral-500">1. Where should we bring it?</h2>
        <div className="mt-3 space-y-2">
          {runs.map((r) => { const isFull = !r.open || shop.full.includes(r.id); return (
            <label key={r.id} className={`flex items-center gap-3 rounded-xl border p-3 ${isFull ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'} ${dropId === r.id && !isFull ? 'border-brand bg-red-50' : 'border-neutral-200'}`}>
              <input type="radio" name="drop" value={r.id} disabled={isFull} checked={dropId === r.id && !isFull} onChange={() => setDropId(r.id)} className="h-4 w-4 accent-[#DC143C]" />
              <span className="flex-1">
                <span className="block font-semibold">{r.name}{r.state === 'closed' ? ' · Closed for today' : r.state === 'early' ? ` · Opens at ${formatTime(ORDER_OPENS)}` : isFull ? ' · This run is full' : ''}</span>
                <span className="block text-sm text-neutral-600">{r.point} · Today at {formatTime(r.time)}</span>
              </span>
              <span className="text-right text-xs text-neutral-500">Order by<br /><span className="font-semibold text-neutral-800">{formatTime(r.cutoff)}</span></span>
            </label>
          ); })}
        </div>
        {noneOpen ? (
          <p role="status" className="mt-3 rounded-xl border-2 border-brand bg-red-50 px-3 py-3 font-semibold text-ink">
            {runs[0].state === 'early'
              ? `Ordering opens today at ${formatTime(ORDER_OPENS)}. Please come back then.`
              : `Orders are closed for today. You can order tomorrow from ${formatTime(ORDER_OPENS)} until the cut-off for your campus.`}
          </p>
        ) : picked && !picked.open ? (
          <p role="status" className="mt-3 rounded-xl border-2 border-brand bg-red-50 px-3 py-3 font-semibold text-ink">{closedMessage(picked)}</p>
        ) : null}
      </section>

      <section aria-labelledby="what" className="pt-6">
        <div className="flex items-center justify-between px-4">
          <h2 id="what" className="text-sm font-semibold uppercase tracking-wide text-neutral-500">2. Choose your food</h2>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={vegOnly} onChange={(e) => setVegOnly(e.target.checked)} className="h-4 w-4 accent-green-700" />
            Veg only
          </label>
        </div>
        <div className="no-scrollbar sticky top-0 z-10 mt-3 flex gap-2 overflow-x-auto border-b border-neutral-100 bg-white px-4 py-2" role="tablist" aria-label="Menu categories">
          {CATEGORIES.map((c) => (
            <button key={c} role="tab" aria-selected={category === c} onClick={() => setCategory(c)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium ${category === c ? 'bg-ink text-white' : 'bg-neutral-100 text-neutral-700'}`}>
              {CATEGORY_LABELS[c] || c}
            </button>
          ))}
        </div>
        <ul className="divide-y divide-neutral-100 px-4">
          {visible.map((m) => (
            <li key={m.id} className="flex items-start gap-3 py-3">
              <span className="mt-1"><VegMark isVeg={m.isVeg} /></span>
              <div className="min-w-0 flex-1">
                <p className="font-medium leading-snug">{m.name}</p>
                <p className="text-sm font-semibold">{rupee(m.price)}</p>
                {m.description && <p className="mt-0.5 line-clamp-2 text-sm text-neutral-500">{m.description}</p>}
              </div>
              {shop.soldOut.includes(m.id)
                ? <span className="flex h-9 w-20 items-center justify-center rounded-lg bg-neutral-100 text-xs font-semibold text-neutral-500">Sold out</span>
                : <Stepper qty={cart[m.id] || 0} onChange={(q) => setQty(m.id, q)} name={m.name} />}
            </li>
          ))}
          {visible.length === 0 && <li className="py-6 text-center text-sm text-neutral-500">No vegetarian items in this section.</li>}
        </ul>
      </section>

      <footer className="px-4 pb-4 pt-8 text-center text-xs text-neutral-500">
        <p>{OUTLET.name} · Orders close {CUTOFF_MINUTES} minutes before each run.</p>
        <p className="mt-1">We use your name and mobile number only to deliver this order.</p>
        <p className="mt-1">{OUTLET.legalName}{OUTLET.fssai && ` · FSSAI Lic. No. ${OUTLET.fssai}`}{OUTLET.gstin && ` · GSTIN ${OUTLET.gstin}`}</p>
        <p className="mt-1">
          Need help? <a className="underline" href={`https://wa.me/${OUTLET.whatsapp}`}>WhatsApp us</a> or call <a className="underline" href={`tel:${OUTLET.phone}`}>{OUTLET.phone.replace('+91', '+91 ')}</a>.
        </p>
      </footer>

      {count > 0 && !checkout && (
        <div className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-lg border-t border-neutral-200 bg-white p-3">
          {shortBy > 0 && <p className="mb-2 text-center text-sm text-neutral-600">Add {rupee(shortBy)} more to reach the {rupee(MIN_ORDER)} minimum.</p>}
          <button disabled={!run || shortBy > 0 || shop.paused} onClick={() => { setError(''); setCheckout(true); }}
            className="flex w-full items-center justify-between rounded-xl bg-brand px-4 py-3 font-semibold text-white disabled:bg-neutral-300">
            <span>{count} {count === 1 ? 'item' : 'items'} · {rupee(subtotal)} <span className="font-normal">+ GST</span></span>
            <span>{shop.paused ? 'Orders paused' : noneOpen ? 'Closed for today' : !run ? 'Choose an open campus' : 'Review order'}</span>
          </button>
        </div>
      )}

      {checkout && run && (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/50" role="dialog" aria-modal="true" aria-labelledby="review-title">
          <form onSubmit={pay} className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 id="review-title" className="text-lg font-bold">Review and pay</h2>
              <button type="button" onClick={() => setCheckout(false)} className="rounded-lg px-3 py-1 text-sm font-medium text-neutral-600">Back to menu</button>
            </div>
            <p className="mt-2 rounded-lg bg-neutral-100 px-3 py-2 text-sm">
              <span className="font-semibold">{run.point}</span> · Today at {formatTime(run.time)}
            </p>
            <ul className="mt-3 divide-y divide-neutral-100">
              {lines.map((l) => (
                <li key={l.id} className="flex items-center gap-3 py-2">
                  <VegMark isVeg={l.isVeg} />
                  <span className="min-w-0 flex-1 text-sm">{l.name}</span>
                  <Stepper qty={l.qty} onChange={(q) => setQty(l.id, q)} name={l.name} />
                  <span className="w-16 text-right text-sm font-semibold tabular-nums">{rupee(l.price * l.qty)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-2 space-y-1 border-t border-neutral-200 pt-3 text-sm">
              <div className="flex justify-between"><dt>Item total</dt><dd className="tabular-nums">{rupee(bill.subtotal)}</dd></div>
              {bill.discount > 0 && <div className="flex justify-between font-semibold text-green-800"><dt>Code {coupon.code}</dt><dd className="tabular-nums">−{rupee(bill.discount)}</dd></div>}
              <div className="flex justify-between"><dt>CGST {GST_PERCENT / 2}%</dt><dd className="tabular-nums">{money(bill.cgst)}</dd></div>
              <div className="flex justify-between"><dt>SGST {GST_PERCENT / 2}%</dt><dd className="tabular-nums">{money(bill.sgst)}</dd></div>
              {bill.roundOff !== 0 && <div className="flex justify-between"><dt>Round off</dt><dd className="tabular-nums">{bill.roundOff > 0 ? '+' : '−'}{money(Math.abs(bill.roundOff))}</dd></div>}
              <div className="flex justify-between"><dt>Delivery to the gate</dt><dd>Free</dd></div>
              <div className="flex justify-between pt-1 text-base font-bold"><dt>To pay</dt><dd className="tabular-nums">{rupee(bill.total)}</dd></div>
            </dl>

            <div className="mt-3">
              <label htmlFor="coupon" className="block text-sm font-medium">Have a code? <span className="font-normal text-neutral-500">(optional)</span></label>
              <div className="mt-1 flex gap-2">
                <input id="coupon" value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase())} maxLength={20} autoCapitalize="characters" autoComplete="off"
                  className="min-w-0 flex-1 rounded-lg border border-neutral-300 px-3 py-2.5 text-base uppercase" />
                <button type="button" onClick={applyCoupon} disabled={!couponInput.trim()} className="rounded-lg border border-brand px-4 font-semibold text-brand disabled:border-neutral-300 disabled:text-neutral-400">Apply</button>
              </div>
              {couponMsg && <p role="status" className={`mt-1 text-sm ${coupon ? 'font-semibold text-green-800' : 'text-red-800'}`}>{couponMsg}</p>}
            </div>

            <div className="mt-4 space-y-3">
              <label className="block text-sm font-medium">Your name
                <input required minLength={2} maxLength={60} autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-base" />
              </label>
              <label className="block text-sm font-medium">Mobile number
                <input required inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} autoComplete="tel-national" value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '') })} aria-describedby="phone-help"
                  className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-base" />
                <span id="phone-help" className="mt-1 block text-xs font-normal text-neutral-500">10 digits. Our rider calls this number at the gate.</span>
              </label>
              <label className="block text-sm font-medium">Hostel and room <span className="font-normal text-neutral-500">(optional)</span>
                <input maxLength={80} value={form.hostel} onChange={(e) => setForm({ ...form, hostel: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-base" />
              </label>
            </div>

            <div className="mt-4 rounded-xl border-2 border-brand bg-red-50 p-3">
              <TermsList className="text-sm" />
              <label className="mt-3 flex items-start gap-3 text-sm font-semibold">
                <input type="checkbox" required checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#DC143C]" />
                I have read this and agree. I will collect my order at {run.point} at {formatTime(run.time)}.
              </label>
              <p className="mt-2 text-xs text-neutral-600">We will send an order update to this mobile number on WhatsApp.</p>
            </div>

            {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
            {shortBy > 0 && <p className="mt-3 text-sm text-neutral-600">Add {rupee(shortBy)} more to reach the {rupee(MIN_ORDER)} minimum.</p>}

            <button type="submit" disabled={busy || shortBy > 0 || count === 0 || !agreed} className="mt-4 w-full rounded-xl bg-brand px-4 py-3.5 font-semibold text-white disabled:bg-neutral-300">
              {busy ? 'Opening payment…' : `Pay ${rupee(bill.total)}`}
            </button>
            <p className="mt-2 text-center text-xs text-neutral-500">Secure payment by Cashfree. UPI, cards and net banking accepted.</p>
          </form>
        </div>
      )}
    </div>
  );
}
