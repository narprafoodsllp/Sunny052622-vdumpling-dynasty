// Who may do what. Checked on the server for every request; the screens use
// the same table only to decide what to show.
export const ROLES = ['owner', 'manager', 'kitchen', 'rider'];
export const ROLE_LABELS = { owner: 'Owner', manager: 'Manager', kitchen: 'Kitchen / biller', rider: 'Rider' };

const CAN = {
  viewOrders: ['owner', 'manager', 'kitchen', 'rider'],
  kitchenSteps: ['owner', 'manager', 'kitchen'],       // accept, ready
  deliverySteps: ['owner', 'manager', 'rider'],        // delivered, left at gate
  shopSwitches: ['owner', 'manager', 'kitchen'],       // stop orders, sold out
  alerts: ['owner', 'manager', 'kitchen', 'rider'],
  reports: ['owner', 'manager'],
  coupons: ['owner'],
  menu: ['owner'],
  staff: ['owner'],
};
export const can = (role, what) => Boolean(CAN[what]?.includes(role));

export const cleanPhone = (v) => { const d = String(v || '').replace(/\D/g, ''); return d.length === 12 && d.startsWith('91') ? d.slice(2) : d; };
export const validPhone = (v) => /^[6-9]\d{9}$/.test(v);

// Six digits, and not one of the PINs everybody tries first.
export function pinProblem(pin) {
  if (!/^\d{6}$/.test(String(pin || ''))) return 'The PIN must be exactly 6 digits.';
  if (/^(\d)\1{5}$/.test(pin)) return 'Do not use the same digit six times.';
  if ('01234567890'.includes(pin) || '09876543210'.includes(pin)) return 'Do not use digits in a row, such as 123456.';
  return '';
}
