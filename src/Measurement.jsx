import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { actionFor, publicPage } from './vddActions.js';
import { allMenuPages } from './data/menuPages.js';
import { ACTIVE_OUTLETS, SITE_URL } from './data/outlets.js';

const routes = ['/', '/menu', '/outlets', '/contact', ...allMenuPages.map(p => p.path),
  ...ACTIVE_OUTLETS.map(o => '/outlets/' + o.id)];
const preference = 'vdd.analytics.v1';
const container = 'GTM-P46H97J9';

export default function Measurement() {
  const { pathname } = useLocation();
  const page = publicPage(pathname, routes);
  const [choice, setChoice] = useState(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (location.origin !== SITE_URL) return;
    try { setChoice(localStorage.getItem(preference)); } catch { /* session only */ }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready || !page || choice !== 'yes') return;
    const layer = window.dataLayer = window.dataLayer || [];
    if (!document.getElementById(container)) {
      layer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      const script = document.createElement('script');
      script.id = container;
      script.async = true;
      script.src = 'https://www.googletagmanager.com/gtm.js?id=' + container;
      document.head.appendChild(script);
    }
    const details = { vdd_path: page, vdd_outlet: page.startsWith('/outlets/') ? page.split('/')[2] : 'none' };
    layer.push({ event: 'vdd_page_view', ...details });
    function onClick(e) {
      const action = actionFor(e.target.closest?.('a[href]')?.href);
      if (action) layer.push({ event: action, ...details });
    }
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [ready, page, choice]);
  function save(value) {
    try { localStorage.setItem(preference, value); } catch { /* session only */ }
    setChoice(value);
    if (choice === 'yes' && value === 'no') window.location.reload();
  }
  if (!ready || !page) return null;
  if (choice) return <div className="text-center text-sm py-4 pb-24">
    <button className="underline" onClick={() => save(choice === 'yes' ? 'no' : 'yes')}>
      {choice === 'yes' ? 'Disable Google Analytics' : 'Allow Google Analytics'}
    </button></div>;
  return <aside aria-label="Optional analytics" className="fixed z-50 bottom-20 left-4 right-4 mx-auto max-w-md rounded-xl bg-white p-4 text-gray-900 shadow-xl border">
    <p className="text-sm">May we use Google Analytics cookies to measure page views and clicks on calls, directions and delivery links? <a className="underline" href="/privacy">Privacy policy</a></p>
    <div className="flex gap-3 mt-3">{['no','yes'].map(value =>
      <button key={value} className="flex-1 border rounded-lg p-2" onClick={() => save(value)}>
        {value === 'yes' ? 'Allow analytics' : 'Decline'}
      </button>)}</div>
  </aside>;
}
