// Send only known actions and public paths. Never include phone numbers or query strings.
export function actionFor(href) {
  if (!href) return null;
  let u;
  try { u = new URL(href); } catch { return null; }
  if (u.protocol === 'tel:') return 'call_click';
  if (u.protocol !== 'https:') return null;
  if (['maps.app.goo.gl', 'maps.google.com'].includes(u.hostname) ||
      (['google.com','www.google.com'].includes(u.hostname) && /^\/maps(\/|$)/.test(u.pathname))) return 'directions_click';
  if (/(^|\.)swiggy\.com$/.test(u.hostname)) return 'swiggy_click';
  if (/(^|\.)zomato\.com$/.test(u.hostname)) return 'zomato_click';
  return null;
}

export function publicPage(path, routes) {
  if (routes.includes(path)) return path;
  return null;
}
