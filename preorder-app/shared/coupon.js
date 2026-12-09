// Coupon rules, shared by the server (which decides) and the tests.
//
// A coupon looks like:
// { code: 'IIT10', type: 'percent' | 'flat', value: 10, maxOff: 50, minOrder: 300,
//   expires: '2026-12-31', excludeMomo: true, oncePerPhone: true, active: true }

export const MOMO_CATEGORIES = ['Momo', 'Himalayan'];

export function normaliseCode(code) {
  return String(code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20);
}

// items: [{ price, qty, category }]. today: 'YYYY-MM-DD' in India time.
export function applyCoupon(coupon, items, today) {
  if (!coupon || coupon.active === false) return { discount: 0, error: 'That code is not valid.' };
  if (coupon.expires && today > coupon.expires) return { discount: 0, error: 'That code has expired.' };
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  if (coupon.minOrder && subtotal < coupon.minOrder) {
    return { discount: 0, error: `That code needs an order of ₹${coupon.minOrder} or more before GST.` };
  }
  const eligible = coupon.excludeMomo
    ? items.filter((i) => !MOMO_CATEGORIES.includes(i.category)).reduce((s, i) => s + i.price * i.qty, 0)
    : subtotal;
  if (eligible <= 0) return { discount: 0, error: 'That code does not apply to Mo:Mo. Add another item to use it.' };
  let discount = coupon.type === 'flat' ? Number(coupon.value) : Math.floor(eligible * Number(coupon.value) / 100);
  if (coupon.maxOff) discount = Math.min(discount, Number(coupon.maxOff));
  discount = Math.max(0, Math.min(Math.floor(discount), eligible));
  if (discount <= 0) return { discount: 0, error: 'That code is not valid.' };
  return { discount, error: '' };
}

// Checks a coupon typed into the admin screen and returns a clean copy.
export function cleanCoupon(input) {
  const code = normaliseCode(input?.code);
  const type = input?.type === 'flat' ? 'flat' : 'percent';
  const value = Math.floor(Number(input?.value));
  const maxOff = Math.max(0, Math.floor(Number(input?.maxOff) || 0));
  const minOrder = Math.max(0, Math.floor(Number(input?.minOrder) || 0));
  const expires = /^\d{4}-\d{2}-\d{2}$/.test(input?.expires || '') ? input.expires : '';
  if (code.length < 3) return { error: 'The code needs at least 3 letters or numbers.' };
  if (!(value >= 1)) return { error: 'Enter how much the code takes off.' };
  if (type === 'percent' && value > 50) return { error: 'A percentage code cannot be more than 50%.' };
  if (type === 'flat' && value > 500) return { error: 'A flat code cannot be more than ₹500.' };
  if (!expires) return { error: 'Choose the last day the code works.' };
  return { coupon: { code, type, value, maxOff, minOrder, expires, excludeMomo: input?.excludeMomo !== false, oncePerPhone: input?.oncePerPhone !== false, active: input?.active !== false } };
}
