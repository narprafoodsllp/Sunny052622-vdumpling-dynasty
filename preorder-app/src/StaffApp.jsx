import { useEffect, useState } from 'react';
import { api } from './lib.js';
import { can, ROLES, ROLE_LABELS } from '../shared/roles.js';
import KitchenPage from './KitchenPage.jsx';
import RiderPage from './RiderPage.jsx';
import AdminPage from './AdminPage.jsx';
import ReportsPage from './ReportsPage.jsx';
import MenuPage from './MenuPage.jsx';

const post = (path, body) => api(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const field = 'mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-base';
const digits = (max) => ({ inputMode: 'numeric', pattern: `\\d{${max}}`, maxLength: max, autoComplete: 'off' });

function SignIn({ needsOwner, onDone }) {
  const [mode, setMode] = useState(needsOwner ? 'first' : 'login'); // login | setpin | first
  const [f, setF] = useState({ phone: '', pin: '', pin2: '', code: '', name: '', adminKey: '' });
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      if (mode === 'first') {
        const d = await post('/api/auth', { action: 'firstowner', adminKey: f.adminKey, name: f.name, phone: f.phone });
        setF({ ...f, adminKey: '', code: d.setupCode });
        setNote('You are added as the first owner. Now choose your PIN.');
        setMode('setpin');
      } else if (mode === 'setpin') {
        if (f.pin !== f.pin2) throw new Error('The two PINs do not match.');
        onDone((await post('/api/auth', { action: 'setpin', phone: f.phone, code: f.code, pin: f.pin })).staff);
      } else {
        onDone((await post('/api/auth', { action: 'login', phone: f.phone, pin: f.pin })).staff);
      }
    } catch (err) { setError(err.message); }
    setBusy(false);
  }

  return (
    <div className="mx-auto min-h-screen max-w-sm px-4 py-10">
      <h1 className="text-2xl font-bold">VDD staff</h1>
      <p className="mt-1 text-sm text-neutral-600">
        {mode === 'login' && 'Sign in with your mobile number and PIN.'}
        {mode === 'setpin' && 'Enter the setup code an owner gave you, then choose your own 6-digit PIN.'}
        {mode === 'first' && 'First-time setup. Enter the admin key from Vercel once to add yourself as the first owner.'}
      </p>
      {note && <p role="status" className="mt-3 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-900">{note}</p>}
      <form onSubmit={submit} className="mt-5 space-y-3">
        {mode === 'first' && (
          <>
            <label className="block text-sm font-medium">Admin key<input type="password" required autoComplete="off" value={f.adminKey} onChange={set('adminKey')} className={field} /></label>
            <label className="block text-sm font-medium">Your name<input required maxLength={60} value={f.name} onChange={set('name')} className={field} /></label>
          </>
        )}
        <label className="block text-sm font-medium">Mobile number<input required type="tel" autoComplete="username" {...digits(10)} value={f.phone} onChange={set('phone')} className={field} /></label>
        {mode === 'setpin' && <label className="block text-sm font-medium">Setup code<input required {...digits(6)} value={f.code} onChange={set('code')} className={field} /></label>}
        {mode !== 'first' && <label className="block text-sm font-medium">{mode === 'setpin' ? 'New PIN (6 digits)' : 'PIN'}<input required type="password" autoComplete={mode === 'setpin' ? 'new-password' : 'current-password'} inputMode="numeric" pattern="\d{6}" maxLength={6} value={f.pin} onChange={set('pin')} className={field} /></label>}
        {mode === 'setpin' && <label className="block text-sm font-medium">New PIN again<input required type="password" autoComplete="new-password" inputMode="numeric" pattern="\d{6}" maxLength={6} value={f.pin2} onChange={set('pin2')} className={field} /></label>}
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
        <button type="submit" disabled={busy} className="w-full rounded-xl bg-brand px-4 py-3 font-semibold text-white disabled:bg-neutral-300">
          {mode === 'login' ? 'Sign in' : mode === 'setpin' ? 'Save PIN and sign in' : 'Add me as owner'}
        </button>
      </form>
      {mode !== 'first' && (
        <button type="button" onClick={() => { setError(''); setMode(mode === 'login' ? 'setpin' : 'login'); }} className="mt-4 text-sm font-semibold underline">
          {mode === 'login' ? 'First time, or forgot your PIN? Use a setup code' : 'I already have a PIN'}
        </button>
      )}
    </div>
  );
}

const STATE = { ready: 'PIN set', waiting: 'Waiting for them to set a PIN', expired: 'Setup code expired', removed: 'Removed' };

function TeamPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', phone: '', role: 'kitchen' });
  const [code, setCode] = useState(null);

  useEffect(() => { api('/api/staff').then(setData).catch((e) => setError(e.message)); }, []);

  async function send(body, forWhom) {
    setError(''); setCode(null);
    try {
      const d = await post('/api/staff', body);
      setData(d);
      if (d.setupCode) setCode({ code: d.setupCode, ...forWhom });
      return true;
    } catch (e) { setError(e.message); return false; }
  }

  if (!data) return <p className={`p-6 ${error ? 'text-red-800' : 'text-neutral-600'}`} role={error ? 'alert' : undefined}>{error || 'Loading…'}</p>;
  return (
    <div className="mx-auto max-w-2xl p-4">
      <h1 className="text-xl font-bold">Team</h1>
      {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
      {code && (
        <div role="status" className="mt-3 rounded-xl border-2 border-green-700 bg-green-50 p-4">
          <p className="font-semibold">Setup code for {code.name}: <span className="select-all font-mono text-2xl">{code.code}</span></p>
          <p className="mt-1 text-sm">Tell them this code in person or by phone. They open the staff page, tap "Use a setup code", enter mobile {code.phone} and this code, and choose their own PIN. It works once, for 24 hours, and is not shown again.</p>
        </div>
      )}
      <ul className="mt-4 divide-y divide-neutral-100 rounded-xl border border-neutral-200 bg-white px-4">
        {data.staff.map((s) => (
          <li key={s.id} className={`flex flex-wrap items-center justify-between gap-2 py-3 text-sm ${s.active ? '' : 'text-neutral-400'}`}>
            <span><span className="text-base font-semibold">{s.name}</span> · {ROLE_LABELS[s.role]}<br />{s.phone} · {STATE[s.state]}</span>
            <span className="flex gap-2">
              <button onClick={() => send({ add: { name: s.name, phone: s.phone, role: s.role } }, s)} className="rounded-lg border border-neutral-300 px-3 py-1.5 font-medium">{s.active ? 'New setup code' : 'Add back'}</button>
              {s.active && <button onClick={() => window.confirm(`Remove ${s.name}? They are signed out at once and cannot sign in again.`) && send({ remove: s.id })} className="rounded-lg border border-neutral-300 px-3 py-1.5 font-medium text-red-800">Remove</button>}
            </span>
          </li>
        ))}
      </ul>

      <form onSubmit={async (e) => { e.preventDefault(); if (await send({ add: form }, form)) setForm({ name: '', phone: '', role: 'kitchen' }); }} className="mt-6 rounded-xl border border-neutral-200 bg-white p-4">
        <h2 className="text-lg font-bold">Add a person</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <label className="block text-sm font-medium">Name<input required maxLength={60} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={field} /></label>
          <label className="block text-sm font-medium">Mobile number<input required type="tel" {...digits(10)} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={field} /></label>
          <label className="block text-sm font-medium">Role<select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className={field}>{ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}</select></label>
        </div>
        <button type="submit" className="mt-4 rounded-xl bg-brand px-4 py-3 font-semibold text-white">Add and get a setup code</button>
      </form>

      <h2 className="mt-8 text-lg font-bold">Who did what</h2>
      <ul className="mt-2 divide-y divide-neutral-100 rounded-xl border border-neutral-200 bg-white px-4 text-sm">
        {data.log.length === 0 && <li className="py-3 text-neutral-600">Nothing yet.</li>}
        {data.log.map((l, i) => (
          <li key={i} className="flex flex-wrap justify-between gap-2 py-2">
            <span><span className="font-semibold">{l.staff_name}</span> · {l.action}{l.detail?.order ? ` · ${String(l.detail.order).slice(-6)}` : ''}{l.detail?.code ? ` · ${l.detail.code}` : ''}{l.detail?.name ? ` · ${l.detail.name}` : ''}</span>
            <span className="text-neutral-500">{new Date(l.at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const TABS = [
  { id: 'orders', label: 'Orders', show: (r) => can(r, 'kitchenSteps'), page: KitchenPage },
  { id: 'deliveries', label: 'Deliveries', show: (r) => can(r, 'deliverySteps'), page: RiderPage },
  { id: 'reports', label: 'Reports', show: (r) => can(r, 'reports'), page: ReportsPage },
  { id: 'menu', label: 'Menu', show: (r) => can(r, 'menu'), page: MenuPage },
  { id: 'coupons', label: 'Coupons', show: (r) => can(r, 'coupons'), page: AdminPage },
  { id: 'team', label: 'Team', show: (r) => can(r, 'staff'), page: TeamPage },
];

// One address for everyone who works here: /staff. What a person sees
// depends on their role; the server checks the role again on every request.
export default function StaffApp() {
  const [state, setState] = useState(null); // { staff, needsOwner }
  const [tab, setTab] = useState('');

  useEffect(() => {
    // Old links carried a shared key in the address. Never keep it there.
    if (window.location.search || window.location.pathname !== '/staff') window.history.replaceState(null, '', '/staff');
    api('/api/auth').then(setState).catch(() => setState({ staff: null }));
    const out = () => setState((s) => ({ ...s, staff: null, needsOwner: false }));
    window.addEventListener('vdd-signed-out', out);
    return () => window.removeEventListener('vdd-signed-out', out);
  }, []);

  if (!state) return <p className="p-6 text-neutral-600">Loading…</p>;
  if (!state.staff) return <SignIn needsOwner={state.needsOwner} onDone={(staff) => setState({ staff })} />;

  const tabs = TABS.filter((t) => t.show(state.staff.role));
  const current = tabs.find((t) => t.id === tab) || tabs[0];
  const Page = current.page;
  return (
    <>
      <header className="screen sticky top-0 z-[60] flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 bg-white px-4 py-2">
        <nav className="flex flex-wrap gap-1" aria-label="Staff sections">
          {tabs.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} aria-current={t.id === current.id ? 'page' : undefined}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${t.id === current.id ? 'bg-ink text-white' : 'text-ink hover:bg-neutral-100'}`}>{t.label}</button>
          ))}
        </nav>
        <span className="flex items-center gap-3 text-sm">
          <span>{state.staff.name} · {ROLE_LABELS[state.staff.role]}</span>
          <button onClick={async () => { await post('/api/auth', { action: 'logout' }).catch(() => {}); setState({ staff: null }); }} className="rounded-lg border border-neutral-300 px-3 py-1.5 font-medium">Sign out</button>
        </span>
      </header>
      <Page key={current.id} />
    </>
  );
}
