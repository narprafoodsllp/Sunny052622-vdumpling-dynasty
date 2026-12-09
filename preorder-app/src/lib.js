export const rupee = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
// With paise, for tax lines.
export const money = (n) => `₹${Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export async function api(path, options) {
  const res = await fetch(path, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

// Remembering the customer's details is a convenience only; storage can be
// unavailable in private windows, so every access is guarded.
export const saved = {
  get() { try { return JSON.parse(localStorage.getItem('vdd-customer') || '{}'); } catch { return {}; } },
  set(v) { try { localStorage.setItem('vdd-customer', JSON.stringify(v)); } catch { /* ignore */ } },
};
